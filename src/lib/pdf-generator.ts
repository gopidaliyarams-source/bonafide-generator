import {
  PDFDocument,
  PDFFont,
  PDFImage,
  PDFPage,
  StandardFonts,
  rgb,
} from "pdf-lib";
import {
  buildCertificateBodyRuns,
  formatDisplayDate,
  sanitizePdfText,
  type TextRun,
} from "./certificate-utils";
import type { CertificateRecord, CollegeSettingsData } from "./types";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 52;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;

const INK_BLACK = rgb(0.08, 0.08, 0.09);
const INK_MUTED = rgb(0.22, 0.22, 0.25);

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function embedDataUrlImage(
  pdfDoc: PDFDocument,
  dataUrl: string | null | undefined
): Promise<PDFImage | null> {
  if (!dataUrl) return null;
  const match = /^data:image\/(png|jpeg|jpg);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;

  const format = match[1].toLowerCase();
  const bytes = base64ToUint8Array(match[2]);

  if (format === "png") {
    return pdfDoc.embedPng(bytes);
  }
  return pdfDoc.embedJpg(bytes);
}

function wrapLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const words = sanitizePdfText(text).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawCenteredWrappedText(
  page: PDFPage,
  text: string,
  yStart: number,
  font: PDFFont,
  fontSize: number,
  lineHeight: number,
  maxWidth: number,
  color = INK_BLACK
): number {
  const lines = wrapLines(text, font, fontSize, maxWidth);
  let y = yStart;
  for (const line of lines) {
    const width = font.widthOfTextAtSize(line, fontSize);
    page.drawText(line, {
      x: (A4_WIDTH - width) / 2,
      y,
      size: fontSize,
      font,
      color,
    });
    y -= lineHeight;
  }
  return y;
}

function drawDefaultCrest(page: PDFPage, centerX: number, centerY: number) {
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: 21,
    borderColor: INK_MUTED,
    borderWidth: 1.2,
  });
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: 16,
    borderColor: INK_MUTED,
    borderWidth: 0.7,
  });
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: 5,
    borderColor: INK_MUTED,
    borderWidth: 0.9,
  });
  // Small ribbon bar below emblem
  page.drawRectangle({
    x: centerX - 18,
    y: centerY - 26,
    width: 36,
    height: 6,
    borderColor: INK_MUTED,
    borderWidth: 0.8,
  });
}

interface StyledToken {
  text: string;
  isSpace: boolean;
  bold: boolean;
  underline: boolean;
  width: number;
}

function tokenizeRuns(
  runs: TextRun[],
  fontRegular: PDFFont,
  fontBold: PDFFont,
  fontSize: number
): StyledToken[] {
  const tokens: StyledToken[] = [];

  for (const run of runs) {
    const clean = sanitizePdfText(run.text);
    const parts = clean.split(/(\s+)/);
    const font = run.bold ? fontBold : fontRegular;

    for (const part of parts) {
      if (!part) continue;
      const isSpace = /^\s+$/.test(part);
      // Collapse multi-spaces into a single visual space unless leading/deliberate double spacing
      const normalized = isSpace && part.length > 1 ? "  " : part;
      tokens.push({
        text: normalized,
        isSpace,
        bold: Boolean(run.bold),
        underline: Boolean(run.underline),
        width: font.widthOfTextAtSize(normalized, fontSize),
      });
    }
  }
  return tokens;
}

function drawRichParagraph(
  page: PDFPage,
  runs: TextRun[],
  startX: number,
  startY: number,
  maxWidth: number,
  firstLineIndent: number,
  fontRegular: PDFFont,
  fontBold: PDFFont,
  fontSize: number,
  lineHeight: number
): number {
  const tokens = tokenizeRuns(runs, fontRegular, fontBold, fontSize);
  const lines: { tokens: StyledToken[]; indent: number }[] = [];

  let currentTokens: StyledToken[] = [];
  let currentWidth = 0;
  let isFirstLine = true;

  const lineCapacity = () =>
    isFirstLine ? maxWidth - firstLineIndent : maxWidth;

  for (const token of tokens) {
    if (token.isSpace && currentTokens.length === 0) {
      continue;
    }

    if (currentWidth + token.width > lineCapacity() && currentTokens.length > 0) {
      // Trim trailing space
      while (
        currentTokens.length > 0 &&
        currentTokens[currentTokens.length - 1].isSpace
      ) {
        currentTokens.pop();
      }
      lines.push({
        tokens: currentTokens,
        indent: isFirstLine ? firstLineIndent : 0,
      });
      isFirstLine = false;
      currentTokens = [];
      currentWidth = 0;

      if (token.isSpace) continue;
    }

    currentTokens.push(token);
    currentWidth += token.width;
  }

  if (currentTokens.length > 0) {
    while (
      currentTokens.length > 0 &&
      currentTokens[currentTokens.length - 1].isSpace
    ) {
      currentTokens.pop();
    }
    if (currentTokens.length > 0) {
      lines.push({
        tokens: currentTokens,
        indent: isFirstLine ? firstLineIndent : 0,
      });
    }
  }

  let y = startY;
  lines.forEach((line, lineIdx) => {
    const isLastLine = lineIdx === lines.length - 1;
    const totalTokenWidth = line.tokens.reduce((sum, t) => sum + t.width, 0);
    const spaceTokens = line.tokens.filter((t) => t.isSpace);
    const availableWidth = maxWidth - line.indent;
    const slack = availableWidth - totalTokenWidth;

    // Gentle full justification on non-final lines if slack isn't overly wide
    const extraPerSpace =
      !isLastLine && spaceTokens.length > 0 && slack > 0 && slack < 95
        ? slack / spaceTokens.length
        : 0;

    let x = startX + line.indent;
    for (let i = 0; i < line.tokens.length; i++) {
      const tok = line.tokens[i];
      const font = tok.bold ? fontBold : fontRegular;
      const drawWidth = tok.width + (tok.isSpace ? extraPerSpace : 0);

      if (!tok.isSpace) {
        page.drawText(tok.text, {
          x,
          y,
          size: fontSize,
          font,
          color: INK_BLACK,
        });
      }

      if (tok.underline) {
        // Extend underline smoothly across spaces inside an underlined run
        const prevUnderlined = i > 0 && line.tokens[i - 1].underline;
        const nextUnderlined =
          i < line.tokens.length - 1 && line.tokens[i + 1].underline;
        if (!tok.isSpace || (prevUnderlined && nextUnderlined)) {
          page.drawLine({
            start: { x, y: y - 2.2 },
            end: { x: x + drawWidth, y: y - 2.2 },
            thickness: 0.75,
            color: INK_BLACK,
          });
        }
      }

      x += drawWidth;
    }

    y -= lineHeight;
  });

  return y;
}

export async function generateCertificatePdfBytes(
  certificate: CertificateRecord,
  settings: CollegeSettingsData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Bonafide Certificate - ${certificate.hallTicketNo}`);
  pdfDoc.setSubject("Official College Bonafide Certificate");

  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  const [logoImg, sealImg, sigImg] = await Promise.all([
    embedDataUrlImage(pdfDoc, settings.logoDataUrl),
    embedDataUrlImage(pdfDoc, settings.sealDataUrl),
    embedDataUrlImage(pdfDoc, settings.signatureDataUrl),
  ]);

  // 1. Top 3-column Letterhead Bar
  const topY = A4_HEIGHT - 54;
  const headerFontSize = 9.5;

  if (settings.website?.trim()) {
    const webLine = sanitizePdfText(`Web: ${settings.website.trim()}`);
    page.drawText(webLine, {
      x: MARGIN_X,
      y: topY,
      size: headerFontSize,
      font: fontBold,
      color: INK_BLACK,
    });
  }

  if (settings.email?.trim()) {
    const emailLabel = "Email: ";
    const emailValue = sanitizePdfText(settings.email.trim());
    const emailY = topY - 14;
    page.drawText(emailLabel, {
      x: MARGIN_X,
      y: emailY,
      size: headerFontSize,
      font: fontBold,
      color: INK_BLACK,
    });
    const labelW = fontBold.widthOfTextAtSize(emailLabel, headerFontSize);
    page.drawText(emailValue, {
      x: MARGIN_X + labelW,
      y: emailY,
      size: headerFontSize,
      font: fontRegular,
      color: INK_BLACK,
    });
    const valW = fontRegular.widthOfTextAtSize(emailValue, headerFontSize);
    page.drawLine({
      start: { x: MARGIN_X + labelW, y: emailY - 1.5 },
      end: { x: MARGIN_X + labelW + valW, y: emailY - 1.5 },
      thickness: 0.6,
      color: INK_BLACK,
    });
  }

  if (settings.mobile?.trim()) {
    const mobileText = sanitizePdfText(`Mobile No: ${settings.mobile.trim()}`);
    const mobW = fontBold.widthOfTextAtSize(mobileText, headerFontSize);
    page.drawText(mobileText, {
      x: A4_WIDTH - MARGIN_X - mobW,
      y: topY,
      size: headerFontSize,
      font: fontBold,
      color: INK_BLACK,
    });
  }

  // Center Logo or Crest
  if (logoImg) {
    const maxDim = 54;
    const scale = Math.min(maxDim / logoImg.width, maxDim / logoImg.height);
    const w = logoImg.width * scale;
    const h = logoImg.height * scale;
    page.drawImage(logoImg, {
      x: (A4_WIDTH - w) / 2,
      y: topY - h + 14,
      width: w,
      height: h,
    });
  } else {
    drawDefaultCrest(page, A4_WIDTH / 2, topY - 12);
  }

  // 2. Centered University & College Name Block
  let y = topY - 62;
  if (settings.universityName?.trim()) {
    y = drawCenteredWrappedText(
      page,
      settings.universityName.toUpperCase(),
      y,
      fontBold,
      12.5,
      16,
      CONTENT_WIDTH
    );
  }

  if (settings.collegeName?.trim()) {
    y = drawCenteredWrappedText(
      page,
      settings.collegeName.toUpperCase(),
      y,
      fontBold,
      12.5,
      16,
      CONTENT_WIDTH
    );
  }

  if (settings.address?.trim()) {
    y = drawCenteredWrappedText(
      page,
      settings.address,
      y,
      fontBold,
      9.8,
      14,
      CONTENT_WIDTH
    );
  }

  // Horizontal Rule
  const ruleY = y + 3;
  page.drawLine({
    start: { x: MARGIN_X, y: ruleY },
    end: { x: A4_WIDTH - MARGIN_X, y: ruleY },
    thickness: 1.25,
    color: INK_BLACK,
  });

  // 3. Principal Info Block (Left)
  y = ruleY - 18;
  if (settings.principalName?.trim()) {
    page.drawText(sanitizePdfText(settings.principalName.trim()), {
      x: MARGIN_X,
      y,
      size: 11,
      font: fontBold,
      color: INK_BLACK,
    });
    y -= 14;
  }
  if (settings.principalDesignation?.trim()) {
    page.drawText(sanitizePdfText(settings.principalDesignation.trim()), {
      x: MARGIN_X,
      y,
      size: 10,
      font: fontBold,
      color: INK_BLACK,
    });
    y -= 14;
  }
  if (settings.principalTitle?.trim()) {
    page.drawText(sanitizePdfText(settings.principalTitle.trim()), {
      x: MARGIN_X,
      y,
      size: 11,
      font: fontBold,
      color: INK_BLACK,
    });
    y -= 18;
  }

  // 4. Reference No. & Date Row
  const dateRowY = y - 4;
  if (settings.showRefNo && certificate.certificateNo) {
    const refText = sanitizePdfText(`Ref. No : ${certificate.certificateNo}`);
    page.drawText(refText, {
      x: MARGIN_X,
      y: dateRowY,
      size: 10.5,
      font: fontBold,
      color: INK_BLACK,
    });
  }

  const dateText = sanitizePdfText(
    `Date : ${formatDisplayDate(certificate.issueDate)}`
  );
  const dateW = fontBold.widthOfTextAtSize(dateText, 11);
  page.drawText(dateText, {
    x: A4_WIDTH - MARGIN_X - dateW,
    y: dateRowY,
    size: 11,
    font: fontBold,
    color: INK_BLACK,
  });

  // 5. Title: BONAFIDE CERTIFICATE
  const titleY = dateRowY - 36;
  const titleText = "BONAFIDE CERTIFICATE";
  const titleW = fontBold.widthOfTextAtSize(titleText, 13.5);
  const titleX = (A4_WIDTH - titleW) / 2;
  page.drawText(titleText, {
    x: titleX,
    y: titleY,
    size: 13.5,
    font: fontBold,
    color: INK_BLACK,
  });
  page.drawLine({
    start: { x: titleX, y: titleY - 2.5 },
    end: { x: titleX + titleW, y: titleY - 2.5 },
    thickness: 0.9,
    color: INK_BLACK,
  });

  // 6. Body Paragraph
  const bodyRuns = buildCertificateBodyRuns(
    certificate,
    settings.collegeShortName || settings.collegeName
  );
  const afterBodyY = drawRichParagraph(
    page,
    bodyRuns,
    MARGIN_X,
    titleY - 46,
    CONTENT_WIDTH,
    30,
    fontRegular,
    fontBold,
    12.2,
    25
  );

  // 7. Signature & Seal Block
  const sigY = Math.min(afterBodyY - 68, 250);

  if (sigImg) {
    const maxW = 120;
    const maxH = 48;
    const scale = Math.min(maxW / sigImg.width, maxH / sigImg.height);
    page.drawImage(sigImg, {
      x: MARGIN_X,
      y: sigY + 18,
      width: sigImg.width * scale,
      height: sigImg.height * scale,
    });
  }

  page.drawText(sanitizePdfText(settings.principalTitle || "PRINCIPAL"), {
    x: MARGIN_X,
    y: sigY,
    size: 12,
    font: fontBold,
    color: INK_BLACK,
  });

  // Official College Seal (only when uploaded)
  if (sealImg) {
    const maxDim = 94;
    const scale = Math.min(maxDim / sealImg.width, maxDim / sealImg.height);
    const w = sealImg.width * scale;
    const h = sealImg.height * scale;
    page.drawImage(sealImg, {
      x: MARGIN_X + 120,
      y: sigY - 12,
      width: w,
      height: h,
    });
  }

  return pdfDoc.save();
}
