import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';

const YEAR = 2027;

// ===== STRICT 2-COLOR MONOCHROMATIC PALETTE (EXACTLY 1 BURGUNDY + 1 DUSTY BLUE) =====
const BURGUNDY = '#27070D';
const DUSTY_BLUE = '#B9CAD8';
const LIGHT_PAPER = '#F7F5F0';

const PALETTES = {
  dark: {
    // ONLY 2 COLORS: #3E0C15 (burgundy) + #B9CAD8 (dusty blue)
    pageBg: BURGUNDY,
    cardBg: BURGUNDY,
    fg: DUSTY_BLUE,
    invBg: DUSTY_BLUE,
    invFg: BURGUNDY,
    annualBg: BURGUNDY,
    annualFg: DUSTY_BLUE,
    coverBg: BURGUNDY,
    coverFg: DUSTY_BLUE,
    borderOpacity: 0.55,
    lineOpacity: 0.30,
    mutedOpacity: 0.72,
  },
  light: {
    // Light counterpart strictly using paper + exact same 2 colors
    pageBg: LIGHT_PAPER,
    cardBg: LIGHT_PAPER,
    fg: BURGUNDY,
    invBg: BURGUNDY,
    invFg: DUSTY_BLUE,
    annualBg: DUSTY_BLUE,
    annualFg: BURGUNDY,
    coverBg: BURGUNDY,
    coverFg: DUSTY_BLUE,
    borderOpacity: 0.42,
    lineOpacity: 0.24,
    mutedOpacity: 0.68,
  },
};

const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const MONTHS_SHORT = [
  'JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN',
  'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ',
];
const WEEKDAYS_FULL = [
  'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
  'Quinta-feira', 'Sexta-feira', 'Sábado',
];
const WEEKDAYS_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const WEEKDAYS_LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const SERIF_FONT = fs.existsSync('/System/Library/Fonts/Supplemental/Didot.ttc')
  ? { path: '/System/Library/Fonts/Supplemental/Didot.ttc', family: 'Didot' }
  : { path: null, family: 'Times-Roman' };

const SERIF_BOLD = fs.existsSync('/System/Library/Fonts/Supplemental/Didot.ttc')
  ? { path: '/System/Library/Fonts/Supplemental/Didot.ttc', family: 'Didot-Bold' }
  : { path: null, family: 'Times-Bold' };

function setSerif(doc, bold = false) {
  const f = bold ? SERIF_BOLD : SERIF_FONT;
  if (f.path) doc.font(f.path, f.family);
  else doc.font(f.family);
}

function setSans(doc, bold = false) {
  doc.font(bold ? 'Helvetica-Bold' : 'Helvetica');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function dateKey(y, m0, d) {
  return `${y}_${pad2(m0 + 1)}_${pad2(d)}`;
}

function googleCalendarDayUrl(y, m0, d) {
  const ds = `${y}${pad2(m0 + 1)}${pad2(d)}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=Compromisso&dates=${ds}T090000/${ds}T100000`;
}

function buildWeeksFor2027() {
  const weeks = [];
  const jan1 = new Date(YEAR, 0, 1);
  const start = new Date(YEAR, 0, 1 - jan1.getDay());
  const dec31 = new Date(YEAR, 11, 31);
  let cur = new Date(start);
  let idx = 1;
  while (cur <= dec31) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + i));
    }
    weeks.push({ num: idx, dest: `w_${pad2(idx)}`, days });
    idx += 1;
    cur.setDate(cur.getDate() + 7);
  }
  return weeks;
}

function buildDateToWeekMap(weeks) {
  const map = new Map();
  for (const w of weeks) {
    for (const d of w.days) {
      if (d.getFullYear() === YEAR) {
        map.set(dateKey(YEAR, d.getMonth(), d.getDate()), w);
      }
    }
  }
  return map;
}

function drawCard(doc, C, x, y, w, h, r = 12, inverted = false) {
  doc.save();
  doc.roundedRect(x, y, w, h, r);
  if (inverted) {
    doc.fill(C.invBg);
  } else {
    doc.lineWidth(0.75).strokeColor(C.fg).strokeOpacity(C.borderOpacity).fillColor(C.cardBg).fillAndStroke();
  }
  doc.restore();
}

function drawHairline(doc, C, x1, y1, x2, y2, opacity = null) {
  doc.save();
  doc.lineWidth(0.55).strokeColor(C.fg).strokeOpacity(opacity ?? C.lineOpacity).moveTo(x1, y1).lineTo(x2, y2).stroke();
  doc.restore();
}

function drawBubble(doc, cx, cy, r, color, opacity = 0.9) {
  doc.save();
  doc.lineWidth(1.0).strokeColor(color).strokeOpacity(opacity).circle(cx, cy, r).stroke();
  doc.restore();
}

function drawDotGrid(doc, C, x, y, w, h, step = 18) {
  doc.save();
  doc.fillColor(C.fg).fillOpacity(0.35);
  for (let gx = x + step; gx < x + w; gx += step) {
    for (let gy = y + step; gy < y + h; gy += step) {
      doc.circle(gx, gy, 0.85).fill();
    }
  }
  doc.restore();
}

// 100% uniform monochromatic right tabs (all tabs same color, ONLY active tab inverted!)
function drawRightTabs(doc, C, W, H, activeKey, onAnnualPage = false) {
  const tabW = 24;
  const tabX = W - tabW;
  const tabs = [
    { key: 'index', label: 'INÍ', dest: 'index' },
    { key: 'annual', label: '27', dest: 'annual' },
    ...MONTHS_SHORT.map((m, i) => ({
      key: `m_${pad2(i + 1)}`,
      label: m,
      dest: `m_${pad2(i + 1)}`,
    })),
    { key: 'school', label: 'COL', dest: 'school_s1' },
    { key: 'finances', label: 'FIN', dest: 'finances' },
  ];

  const topPad = 14;
  const botPad = 14;
  const availH = H - topPad - botPad;
  const gap = 2.2;
  const eachH = (availH - gap * (tabs.length - 1)) / tabs.length;

  tabs.forEach((t, idx) => {
    const ty = topPad + idx * (eachH + gap);
    const isActive = activeKey === t.key;

    const bg = isActive ? (onAnnualPage && C.annualBg === DUSTY_BLUE ? LIGHT_PAPER : C.invBg) : C.cardBg;
    const fg = isActive ? (onAnnualPage && C.annualBg === DUSTY_BLUE ? BURGUNDY : C.invFg) : C.fg;

    doc.save();
    doc.roundedRect(tabX, ty, tabW + 4, eachH, 5);
    if (isActive) {
      if (onAnnualPage && C.annualBg === DUSTY_BLUE) {
        doc.lineWidth(0.75).strokeColor(BURGUNDY).fillColor(bg).fillAndStroke();
      } else {
        doc.fill(bg);
      }
    } else {
      doc.lineWidth(0.6).strokeColor(C.fg).strokeOpacity(C.borderOpacity).fillColor(bg).fillAndStroke();
    }
    setSans(doc, true);
    doc.fillColor(fg).fillOpacity(1).fontSize(eachH > 25 ? 6.6 : 5.6);
    doc.text(t.label, tabX, ty + (eachH - 6.8) / 2, {
      width: tabW,
      align: 'center',
      lineBreak: false,
    });
    doc.restore();
    doc.goTo(tabX, ty, tabW, eachH, t.dest);
  });
}

function drawPillButton(doc, C, x, y, w, h, label, destOrUrl, isUrl = false, inverted = false) {
  drawCard(doc, C, x, y, w, h, h / 2, inverted);
  setSans(doc, true);
  doc.fillColor(inverted ? C.invFg : C.fg).fillOpacity(1).fontSize(7.1);
  doc.text(label, x, y + (h - 7.3) / 2, { width: w, align: 'center', lineBreak: false });
  if (isUrl) doc.link(x, y, w, h, destOrUrl);
  else doc.goTo(x, y, w, h, destOrUrl);
}

function drawPageHeader(doc, C, M, CW, subtitle, title, rightButtons = []) {
  setSans(doc, true);
  doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(7.2).text(subtitle, M, M, { characterSpacing: 1.8 });
  doc.fillOpacity(1);
  setSerif(doc, false);
  doc.fillColor(C.fg).fontSize(28).text(title, M, M + 11);

  let curRight = M + CW;
  for (let i = rightButtons.length - 1; i >= 0; i--) {
    const b = rightButtons[i];
    curRight -= b.w;
    drawPillButton(doc, C, curRight, M + 12, b.w, 18, b.label, b.dest, b.isUrl, b.inverted);
    curRight -= 6;
  }
}

export function generatePlannerPdf(orientation, mode, outPath) {
  return new Promise((resolve, reject) => {
    const isLandscape = orientation === 'horizontal';
    const C = PALETTES[mode];
    const W = isLandscape ? 842 : 595;
    const H = isLandscape ? 595 : 842;
    const M = isLandscape ? 26 : 24;
    const CW = W - M - 34;

    const doc = new PDFDocument({
      size: [W, H],
      margin: 0,
      autoFirstPage: false,
      info: {
        Title: `Planner Digital 2027 ${mode === 'dark' ? 'Escuro' : 'Claro'} (${isLandscape ? 'Horizontal' : 'Vertical'})`,
        Author: 'Planner Digital 2027',
        Subject: 'Planner Interativo Monocromático Bordô & Azul para Samsung Notes',
      },
    });

    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    const weeks = buildWeeksFor2027();
    const dateToWeek = buildDateToWeekMap(weeks);

    // =========================================================================
    // 1. COVER PAGE — "PLANNER '27"
    // =========================================================================
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('cover');
    doc.rect(0, 0, W, H).fill(C.coverBg);

    doc.save().lineWidth(0.75).strokeColor(C.coverFg).strokeOpacity(0.32).rect(22, 22, W - 44, H - 44).stroke().restore();

    setSerif(doc, false);
    doc.fillColor(C.coverFg);
    if (isLandscape) {
      doc.fontSize(128).text('PLAN', 56, 110, { characterSpacing: 10 });
      doc.fontSize(128).text("NER '27", 56, 265, { align: 'right', width: W - 118, characterSpacing: 8 });
    } else {
      doc.fontSize(108).text('PLAN', 60, 130, { width: W - 102, align: 'right', characterSpacing: 8 });
      doc.fontSize(108).text("NER '27", 36, 415, { width: W - 72, align: 'left', characterSpacing: 4 });
    }

    setSans(doc, false);
    doc.fillColor(C.coverFg).fillOpacity(0.72).fontSize(9);
    doc.text('TOQUE EM QUALQUER LUGAR PARA ABRIR O ÍNDICE', 0, H - 56, {
      width: W,
      align: 'center',
      characterSpacing: 2,
    });
    doc.fillOpacity(1);
    doc.goTo(0, 0, W, H, 'index');

    // =========================================================================
    // 2. INDEX PAGE — "Planner 2027" (100% uniform monochromatic cards)
    // =========================================================================
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('index');
    doc.rect(0, 0, W, H).fill(C.pageBg);
    drawRightTabs(doc, C, W, H, 'index');

    drawPageHeader(doc, C, M, CW, 'ÍNDICE INTERATIVO • SAMSUNG NOTES', 'Planner 2027', [
      { label: 'GOOGLE AGENDA', dest: 'https://calendar.google.com', isUrl: true, inverted: true, w: 112 },
    ]);

    const secCards = [
      { title: 'Calendário 2027', sub: 'Visão anual clicável', dest: 'annual' },
      { title: 'Colégio • Notas & Faltas', sub: '1º e 2º Semestre (editável)', dest: 'school_s1' },
      { title: 'Planejamento Anual', sub: 'Metas, datas & aniversários', dest: 'annual_goals' },
      { title: 'Controle Financeiro', sub: 'Visão geral do ano', dest: 'finances' },
      { title: 'Hábitos do Ano', sub: 'Constância mensal', dest: 'habits' },
      { title: 'Minhas Leituras', sub: 'Livros & avaliações', dest: 'readings' },
    ];

    const secCols = isLandscape ? 3 : 2;
    const secGap = 10;
    const secW = (CW - secGap * (secCols - 1)) / secCols;
    const secH = isLandscape ? 56 : 52;
    const secStartY = M + 62;

    secCards.forEach((sc, i) => {
      const col = i % secCols;
      const row = Math.floor(i / secCols);
      const bx = M + col * (secW + secGap);
      const by = secStartY + row * (secH + secGap);
      drawCard(doc, C, bx, by, secW, secH, 12, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fillOpacity(1).fontSize(10);
      doc.text(sc.title, bx + 14, by + 13, { width: secW - 28 });
      setSans(doc, false);
      doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(7.8);
      doc.text(sc.sub, bx + 14, by + 30, { width: secW - 28 });
      doc.fillOpacity(1);
      doc.goTo(bx, by, secW, secH, sc.dest);
    });

    const mSecY = secStartY + Math.ceil(secCards.length / secCols) * (secH + secGap) + 18;
    setSans(doc, true);
    doc.fillColor(C.fg).fontSize(8.2).text('MESES DE 2027 (TOQUE PARA ABRIR)', M, mSecY, { characterSpacing: 1.5 });

    const mCols = isLandscape ? 6 : 3;
    const mGap = 9;
    const mCardW = (CW - mGap * (mCols - 1)) / mCols;
    const mCardH = isLandscape ? 78 : 74;
    const mGridY = mSecY + 18;

    MONTHS_PT.forEach((mName, idx) => {
      const col = idx % mCols;
      const row = Math.floor(idx / mCols);
      const bx = M + col * (mCardW + mGap);
      const by = mGridY + row * (mCardH + mGap);
      drawCard(doc, C, bx, by, mCardW, mCardH, 12, false);
      setSerif(doc, false);
      doc.fillColor(C.fg).fillOpacity(1).fontSize(20).text(`.${pad2(idx + 1)}`, bx + 12, by + 10);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(9.5).text(mName, bx + 12, by + 40);
      setSans(doc, false);
      doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(6.8).text('Capa • Mês • Organização', bx + 12, by + 54);
      doc.fillOpacity(1);
      doc.goTo(bx, by, mCardW, mCardH, `m_cover_${pad2(idx + 1)}`);
    });

    // =========================================================================
    // 3. ANNUAL CALENDAR — "CALENDAR 2027"
    // =========================================================================
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('annual');
    doc.rect(0, 0, W, H).fill(C.annualBg);
    drawRightTabs(doc, C, W, H, 'annual', true);

    setSerif(doc, false);
    doc.fillColor(C.annualFg).fontSize(isLandscape ? 46 : 48);
    doc.text(`CALENDAR ${YEAR}`, M, M - 2, { width: CW, characterSpacing: 3 });

    doc.save().lineWidth(0.75).strokeColor(C.annualFg).strokeOpacity(0.35).moveTo(M, M + 52).lineTo(M + CW, M + 52).stroke().restore();

    const aCols = isLandscape ? 4 : 3;
    const aRows = isLandscape ? 3 : 4;
    const aGapX = 16;
    const aGapY = isLandscape ? 14 : 18;
    const aTop = M + 64;
    const aBoxW = (CW - aGapX * (aCols - 1)) / aCols;
    const aBoxH = (H - aTop - M - aGapY * (aRows - 1)) / aRows;

    for (let m = 0; m < 12; m++) {
      const col = m % aCols;
      const row = Math.floor(m / aCols);
      const bx = M + col * (aBoxW + aGapX);
      const by = aTop + row * (aBoxH + aGapY);

      setSans(doc, true);
      doc.fillColor(C.annualFg).fontSize(9.5).text(MONTHS_SHORT[m], bx, by, { characterSpacing: 1.5 });
      doc.goTo(bx, by - 2, aBoxW, 14, `m_${pad2(m + 1)}`);

      const cellW = aBoxW / 7;
      const wdY = by + 16;
      setSans(doc, true);
      doc.fillColor(C.annualFg).fillOpacity(0.65).fontSize(6.5);
      WEEKDAYS_LETTER.forEach((l, wi) => {
        doc.text(l, bx + wi * cellW, wdY, { width: cellW, align: 'center' });
      });
      doc.fillOpacity(1);

      const firstDow = new Date(YEAR, m, 1).getDay();
      const daysInMonth = new Date(YEAR, m + 1, 0).getDate();
      const rowH = (aBoxH - 30) / 6;

      setSans(doc, false);
      doc.fillColor(C.annualFg).fontSize(isLandscape ? 7.6 : 8);
      for (let d = 1; d <= daysInMonth; d++) {
        const slot = firstDow + d - 1;
        const dc = slot % 7;
        const dr = Math.floor(slot / 7);
        const dx = bx + dc * cellW;
        const dy = wdY + 13 + dr * rowH;
        doc.text(String(d), dx, dy, { width: cellW, align: 'center', lineBreak: false });
        doc.goTo(dx, dy - 2, cellW, rowH, `d_${dateKey(YEAR, m, d)}`);
      }
    }

    // =========================================================================
    // 4. ANNUAL GOALS & IMPORTANT DATES (1 General Goals Checklist + Separate Dates & Birthdays)
    // =========================================================================
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('annual_goals');
    doc.rect(0, 0, W, H).fill(C.pageBg);
    drawRightTabs(doc, C, W, H, 'annual');

    drawPageHeader(doc, C, M, CW, 'PLANEJAMENTO ANUAL • 2027', 'Metas, Datas & Aniversários', [
      { label: 'ÍNDICE', dest: 'index', isUrl: false, inverted: false, w: 72 },
    ]);

    const agTop = M + 56;
    const agTotalH = H - agTop - M;
    const agGap = 12;

    if (!isLandscape) {
      // VERTICAL: Top big General Goals Checklist + Bottom 2 separate cards (Datas Importantes | Aniversários)
      const goalsH = agTotalH * 0.48;
      drawCard(doc, C, M, agTop, CW, goalsH, 14, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(8.2).text(`METAS GERAIS DE ${YEAR}`, M + 14, agTop + 12, { characterSpacing: 1.4 });
      drawHairline(doc, C, M + 14, agTop + 26, M + CW - 14, agTop + 26, 0.45);

      // 2 clean checklist columns inside Metas Gerais (18 spacious items total!)
      const gColW = (CW - 40) / 2;
      const gRows = 9;
      const gStep = (goalsH - 42) / gRows;
      for (let col = 0; col < 2; col++) {
        const cx = M + 14 + col * (gColW + 12);
        for (let r = 0; r < gRows; r++) {
          const ry = agTop + 42 + r * gStep;
          drawBubble(doc, cx + 6, ry, 4.4, C.fg);
          drawHairline(doc, C, cx + 18, ry + 4, cx + gColW, ry + 4);
        }
      }

      // Bottom 2 SEPARATE cards: Datas Importantes (left) & Aniversários (right)
      const botY = agTop + goalsH + agGap;
      const botH = agTotalH - goalsH - agGap;
      const halfW = (CW - agGap) / 2;
      const rightX = M + halfW + agGap;

      // Left: DATAS IMPORTANTES
      drawCard(doc, C, M, botY, halfW, botH, 14, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(8.0).text('DATAS IMPORTANTES', M + 14, botY + 12, { characterSpacing: 1.4 });
      drawHairline(doc, C, M + 14, botY + 26, M + halfW - 14, botY + 26, 0.45);
      const dRows = 11;
      const dStep = (botH - 40) / dRows;
      for (let r = 0; r < dRows; r++) {
        const ry = botY + 40 + r * dStep;
        doc.save().lineWidth(0.55).strokeColor(C.fg).strokeOpacity(0.55).roundedRect(M + 14, ry - 5, 30, 12, 3).stroke().restore();
        drawHairline(doc, C, M + 50, ry + 4, M + halfW - 14, ry + 4);
      }

      // Right: ANIVERSÁRIOS
      drawCard(doc, C, rightX, botY, halfW, botH, 14, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(8.0).text('ANIVERSÁRIOS', rightX + 14, botY + 12, { characterSpacing: 1.4 });
      drawHairline(doc, C, rightX + 14, botY + 26, rightX + halfW - 14, botY + 26, 0.45);
      for (let r = 0; r < dRows; r++) {
        const ry = botY + 40 + r * dStep;
        doc.save().lineWidth(0.55).strokeColor(C.fg).strokeOpacity(0.55).roundedRect(rightX + 14, ry - 5, 30, 12, 3).stroke().restore();
        drawHairline(doc, C, rightX + 50, ry + 4, rightX + halfW - 14, ry + 4);
      }
    } else {
      // HORIZONTAL: 3 clean vertical columns (Metas Gerais | Datas Importantes | Aniversários)
      const colW = (CW - agGap * 2) / 3;
      const colsMeta = [
        { title: `METAS GERAIS DE ${YEAR}`, mode: 'checklist' },
        { title: 'DATAS IMPORTANTES', mode: 'date' },
        { title: 'ANIVERSÁRIOS', mode: 'date' },
      ];
      colsMeta.forEach((cm, ci) => {
        const cx = M + ci * (colW + agGap);
        drawCard(doc, C, cx, agTop, colW, agTotalH, 14, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(8.0).text(cm.title, cx + 14, agTop + 12, { characterSpacing: 1.3 });
        drawHairline(doc, C, cx + 14, agTop + 26, cx + colW - 14, agTop + 26, 0.45);
        const rows = 14;
        const step = (agTotalH - 42) / rows;
        for (let r = 0; r < rows; r++) {
          const ry = agTop + 42 + r * step;
          if (cm.mode === 'checklist') {
            drawBubble(doc, cx + 19, ry, 4.4, C.fg);
            drawHairline(doc, C, cx + 30, ry + 4, cx + colW - 14, ry + 4);
          } else {
            doc.save().lineWidth(0.55).strokeColor(C.fg).strokeOpacity(0.55).roundedRect(cx + 14, ry - 5, 28, 12, 3).stroke().restore();
            drawHairline(doc, C, cx + 48, ry + 4, cx + colW - 14, ry + 4);
          }
        }
      });
    }

    // =========================================================================
    // 5. 12 MONTHLY SECTIONS (Cover + Clean Monthly Grid + Practical Monthly Hub)
    // =========================================================================
    for (let m = 0; m < 12; m++) {
      const mNum = pad2(m + 1);
      const mKey = `m_${mNum}`;

      // 5A. Month Editorial Cover ("JAN 01" .. "DEZ 12")
      doc.addPage({ size: [W, H], margin: 0 });
      doc.addNamedDestination(`m_cover_${mNum}`);
      doc.rect(0, 0, W, H).fill(C.coverBg);
      drawRightTabs(doc, C, W, H, mKey);

      setSerif(doc, false);
      doc.fillColor(C.coverFg);
      doc.fontSize(isLandscape ? 148 : 132).text(MONTHS_SHORT[m], M, isLandscape ? 55 : 80, {
        width: CW - 10,
        align: 'right',
        characterSpacing: 6,
      });
      doc.fontSize(isLandscape ? 148 : 136).text(mNum, M, H - (isLandscape ? 210 : 230), {
        characterSpacing: 4,
      });

      drawPillButton(doc, C, M, M + 6, 112, 22, `ABRIR ${MONTHS_PT[m].toUpperCase()}`, mKey, false, true);
      drawPillButton(doc, C, M + 120, M + 6, 128, 22, 'ORGANIZAÇÃO DO MÊS', `m_org_${mNum}`, false, false);

      // 5B. Monthly Calendar Page ("Janeiro .01" — NO S1/S2 pills, Habits + "Checklist do Mês"!)
      doc.addPage({ size: [W, H], margin: 0 });
      doc.addNamedDestination(mKey);
      doc.rect(0, 0, W, H).fill(C.pageBg);
      drawRightTabs(doc, C, W, H, mKey);

      setSans(doc, true);
      doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(7).text(`CALENDÁRIO MENSAL • ${YEAR}`, M, M, { characterSpacing: 1.8 });
      doc.fillOpacity(1);
      setSerif(doc, false);
      doc.fillColor(C.fg).fontSize(32).text(MONTHS_PT[m], M, M + 10);
      doc.fillColor(C.fg).fontSize(30).text(`.${mNum}`, M, M + 12, { width: CW, align: 'right' });

      // Find first week of this month for quick Semana jump
      const firstWk = dateToWeek.get(dateKey(YEAR, m, 1));
      if (firstWk) {
        drawPillButton(doc, C, M + CW - 314, M - 1, 66, 17, 'SEMANAS', firstWk.dest, false, false);
      }
      drawPillButton(doc, C, M + CW - 242, M - 1, 96, 17, 'ORGANIZAÇÃO', `m_org_${mNum}`, false, false);
      drawPillButton(doc, C, M + CW - 140, M - 1, 86, 17, 'GOOGLE AGENDA', 'https://calendar.google.com', true, true);

      // Monthly Goal Bar
      const goalY = M + 49;
      drawCard(doc, C, M, goalY, CW, 20, 10, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(7).text('META DO MÊS:', M + 10, goalY + 6.5, { characterSpacing: 1 });

      // Full-Width Calendar Grid (NO S1, S2... column on the left!)
      const calTop = goalY + 28;
      const firstDow = new Date(YEAR, m, 1).getDay();
      const daysInMonth = new Date(YEAR, m + 1, 0).getDate();
      const numRows = Math.ceil((firstDow + daysInMonth) / 7);
      const bottomBlockH = isLandscape ? 142 : 215;
      const calH = H - calTop - bottomBlockH - M - 12;
      const cellW = CW / 7;
      const cellH = (calH - 18) / numRows;

      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(7.5);
      WEEKDAYS_SHORT.forEach((wd, wi) => {
        doc.text(wd, M + wi * cellW, calTop + 3, { width: cellW, align: 'center' });
      });

      const gridY = calTop + 18;
      drawCard(doc, C, M, gridY, CW, cellH * numRows, 10, false);

      for (let c = 1; c < 7; c++) {
        drawHairline(doc, C, M + c * cellW, gridY, M + c * cellW, gridY + cellH * numRows, 0.38);
      }
      for (let r = 1; r < numRows; r++) {
        drawHairline(doc, C, M, gridY + r * cellH, M + CW, gridY + r * cellH, 0.38);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const slot = firstDow + d - 1;
        const c = slot % 7;
        const r = Math.floor(slot / 7);
        const dx = M + c * cellW;
        const dy = gridY + r * cellH;
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(8.5).text(String(d), dx + 6, dy + 4);
        doc.goTo(dx, dy, cellW, cellH, `d_${dateKey(YEAR, m, d)}`);
      }

      // Bottom: Habit Tracker + "CHECKLIST DO MÊS" (without "Planejamento")
      const botY = gridY + cellH * numRows + 12;
      if (isLandscape) {
        const habW = CW * 0.62;
        const chkW = CW - habW - 10;
        drawMonthlyHabitBox(doc, C, M, botY, habW, bottomBlockH, daysInMonth);
        drawMonthlyChecklistBox(doc, C, M + habW + 10, botY, chkW, bottomBlockH);
      } else {
        const habH = 104;
        drawMonthlyHabitBox(doc, C, M, botY, CW, habH, daysInMonth);
        drawMonthlyChecklistBox(doc, C, M, botY + habH + 10, CW, bottomBlockH - habH - 10);
      }

      // 5C. NEW PAGE 2 OF EACH MONTH: "Organização do Mês" (100% LISO, ZERO GRID!)
      // Includes: Metas & Foco, Datas Importantes & Prazos, Controle Financeiro do Mês,
      // Estudos & Projetos, Checklist do Mês, and Notas Livres!
      doc.addPage({ size: [W, H], margin: 0 });
      doc.addNamedDestination(`m_org_${mNum}`);
      doc.rect(0, 0, W, H).fill(C.pageBg);
      drawRightTabs(doc, C, W, H, mKey);

      drawPageHeader(doc, C, M, CW, `ORGANIZAÇÃO DO MÊS • ${YEAR}`, `${MONTHS_PT[m]} .${mNum}`, [
        { label: `CALENDÁRIO ${MONTHS_SHORT[m]}`, dest: mKey, isUrl: false, inverted: false, w: 98 },
        { label: 'NOTAS & FALTAS', dest: m < 6 ? 'school_s1' : 'school_s2', isUrl: false, inverted: true, w: 98 },
      ]);

      const oTop = M + 52;
      const oTotalH = H - oTop - M;
      const gap = 10;

      if (!isLandscape) {
        // VERTICAL 4-BLOCK SPACIOUS LAYOUT (no Metas & Foco, no duplicate Checklist!)
        const r1H = 160; // Datas Importantes & Prazos (full width, 2 columns!)
        const r2H = 240; // Controle Financeiro do Mês (full width!)
        const r3H = 162; // Estudos & Projetos (full width, 2 columns!)
        const r4H = oTotalH - r1H - r2H - r3H - gap * 3; // Notas Livres do Mês (liso!)

        // Row 1: DATAS IMPORTANTES & PRAZOS (full width, 2 spacious columns!)
        drawCard(doc, C, M, oTop, CW, r1H, 12, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.8).text('DATAS IMPORTANTES & PRAZOS', M + 14, oTop + 11, { characterSpacing: 1.3 });
        drawHairline(doc, C, M + 14, oTop + 25, M + CW - 14, oTop + 25, 0.4);
        const dtColW = (CW - 40) / 2;
        for (let col = 0; col < 2; col++) {
          const cx = M + 14 + col * (dtColW + 12);
          for (let i = 0; i < 5; i++) {
            const ry = oTop + 40 + i * 23;
            doc.save().lineWidth(0.55).strokeColor(C.fg).strokeOpacity(0.55).roundedRect(cx, ry - 5, 28, 12, 3).stroke().restore();
            drawHairline(doc, C, cx + 34, ry + 4, cx + dtColW, ry + 4);
          }
        }

        // Row 2: CONTROLE FINANCEIRO DO MÊS (full width!)
        const r2Y = oTop + r1H + gap;
        drawMonthlyFinanceBlock(doc, C, M, r2Y, CW, r2H);

        // Row 3: ESTUDOS & PROJETOS (full width, 2 columns!)
        const r3Y = r2Y + r2H + gap;
        drawCard(doc, C, M, r3Y, CW, r3H, 12, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.8).text('ESTUDOS & PROJETOS', M + 14, r3Y + 11, { characterSpacing: 1.3 });
        drawHairline(doc, C, M + 14, r3Y + 25, M + CW - 14, r3Y + 25, 0.4);
        for (let col = 0; col < 2; col++) {
          const cx = M + 14 + col * (dtColW + 12);
          for (let i = 0; i < 5; i++) {
            const ry = r3Y + 40 + i * 23;
            drawBubble(doc, cx + 5, ry, 4.2, C.fg);
            drawHairline(doc, C, cx + 17, ry + 4, cx + dtColW, ry + 4);
          }
        }

        // Row 4: NOTAS LIVRES DO MÊS (100% LISO!)
        const r4Y = r3Y + r3H + gap;
        drawCard(doc, C, M, r4Y, CW, r4H, 12, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.8).text('NOTAS LIVRES DO MÊS', M + 14, r4Y + 11, { characterSpacing: 1.3 });
      } else {
        // HORIZONTAL 2-COLUMN SPACIOUS LAYOUT (Datas & Prazos, Financeiro, Estudos, Notas Livres)
        const leftW = CW * 0.52;
        const rightW = CW - leftW - gap;
        const rightX = M + leftW + gap;

        // Left Top: Controle Financeiro
        const finH = oTotalH * 0.56;
        drawMonthlyFinanceBlock(doc, C, M, oTop, leftW, finH);

        // Left Bottom: Datas Importantes & Prazos (full width of left column!)
        const lbY = oTop + finH + gap;
        const lbH = oTotalH - finH - gap;
        drawCard(doc, C, M, lbY, leftW, lbH, 12, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.6).text('DATAS IMPORTANTES & PRAZOS', M + 14, lbY + 10, { characterSpacing: 1.2 });
        const dRowsH = Math.floor((lbH - 32) / 23);
        for (let i = 0; i < dRowsH; i++) {
          const ry = lbY + 34 + i * 23;
          doc.save().lineWidth(0.55).strokeColor(C.fg).strokeOpacity(0.55).roundedRect(M + 14, ry - 5, 28, 12, 3).stroke().restore();
          drawHairline(doc, C, M + 48, ry + 4, M + leftW - 14, ry + 4);
        }

        // Right Top: Estudos & Projetos
        const rtH = oTotalH * 0.52;
        drawCard(doc, C, rightX, oTop, rightW, rtH, 12, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.6).text('ESTUDOS & PROJETOS', rightX + 14, oTop + 10, { characterSpacing: 1.2 });
        const eRows = Math.floor((rtH - 34) / 24);
        for (let i = 0; i < eRows; i++) {
          const ry = oTop + 34 + i * 24;
          drawBubble(doc, rightX + 18, ry, 4.1, C.fg);
          drawHairline(doc, C, rightX + 30, ry + 4, rightX + rightW - 14, ry + 4);
        }

        // Right Bottom: Notas Livres (100% LISO!)
        const rbY = oTop + rtH + gap;
        const rbH = oTotalH - rtH - gap;
        drawCard(doc, C, rightX, rbY, rightW, rbH, 12, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.6).text('NOTAS LIVRES DO MÊS', rightX + 14, rbY + 10, { characterSpacing: 1.2 });
      }
    }

    // =========================================================================
    // 6. 53 WEEKLY PAGES (Sunday to Saturday — 100% LISO & MONOCROMÁTICO!)
    // =========================================================================
    for (const wk of weeks) {
      const repDay = wk.days.find((d) => d.getFullYear() === YEAR) || wk.days[0];
      const repMNum = pad2(repDay.getMonth() + 1);
      const firstD = wk.days[0];
      const lastD = wk.days[6];

      doc.addPage({ size: [W, H], margin: 0 });
      doc.addNamedDestination(wk.dest);
      doc.rect(0, 0, W, H).fill(C.pageBg);
      drawRightTabs(doc, C, W, H, `m_${repMNum}`);

      drawPageHeader(
        doc,
        C,
        M,
        CW,
        `PLANEJAMENTO SEMANAL • ${pad2(firstD.getDate())} ${MONTHS_SHORT[firstD.getMonth()]} – ${pad2(lastD.getDate())} ${MONTHS_SHORT[lastD.getMonth()]}`,
        `Semana ${pad2(wk.num)}`,
        [
          { label: `MÊS ${MONTHS_SHORT[repDay.getMonth()]}`, dest: `m_${repMNum}`, isUrl: false, inverted: false, w: 82 },
          {
            label: 'GOOGLE AGENDA',
            dest: googleCalendarDayUrl(repDay.getFullYear(), repDay.getMonth(), repDay.getDate()),
            isUrl: true,
            inverted: true,
            w: 108,
          },
        ]
      );

      const wTop = M + 48;
      const botH = isLandscape ? 112 : 165;
      const gridH = H - wTop - botH - M - 12;
      const cols = isLandscape ? 4 : 3;
      const rows = isLandscape ? 2 : 3;
      const bGap = 8;
      const boxW = (CW - bGap * (cols - 1)) / cols;
      const boxH = (gridH - bGap * (rows - 1)) / rows;

      const slots = isLandscape
        ? [
            ...wk.days.map((d) => ({ type: 'day', date: d })),
            { type: 'dump', title: 'AFAZERES SOLTOS' },
          ]
        : [
            { type: 'focus', title: 'FOCO DA SEMANA' },
            ...wk.days.map((d) => ({ type: 'day', date: d })),
            { type: 'dump', title: 'AFAZERES SOLTOS' },
          ];

      slots.forEach((slot, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const bx = M + c * (boxW + bGap);
        const by = wTop + r * (boxH + bGap);

        drawCard(doc, C, bx, by, boxW, boxH, 12, false);

        if (slot.type === 'focus') {
          setSans(doc, true);
          doc.fillColor(C.fg).fontSize(7.6).text(slot.title, bx + 12, by + 11, { characterSpacing: 1.2 });
          drawHairline(doc, C, bx + 12, by + 24, bx + boxW - 12, by + 24, 0.4);
          for (let li = 0; li < 5; li++) {
            const ly = by + 39 + li * 26;
            if (ly > by + boxH - 12) break;
            drawBubble(doc, bx + 16, ly, 4, C.fg);
            drawHairline(doc, C, bx + 26, ly + 4, bx + boxW - 12, ly + 4);
          }
        } else if (slot.type === 'dump') {
          setSans(doc, true);
          doc.fillColor(C.fg).fontSize(7.6).text(slot.title, bx + 12, by + 11, { characterSpacing: 1.2 });
          drawHairline(doc, C, bx + 12, by + 24, bx + boxW - 12, by + 24, 0.4);
        } else {
          const d = slot.date;
          const in2027 = d.getFullYear() === YEAR;
          doc.circle(bx + 14, by + 15, 3).fill(C.fg);
          setSans(doc, true);
          doc.fillColor(C.fg).fontSize(8).text(WEEKDAYS_SHORT[d.getDay()], bx + 22, by + 11);
          setSerif(doc, true);
          doc.fillColor(C.fg).fontSize(13).text(pad2(d.getDate()), bx, by + 8, {
            width: boxW - 10,
            align: 'right',
          });
          drawHairline(doc, C, bx + 10, by + 26, bx + boxW - 10, by + 26, 0.38);
          if (in2027) {
            doc.goTo(bx, by, boxW, 28, `d_${dateKey(YEAR, d.getMonth(), d.getDate())}`);
          }
        }
      });

      const wbY = wTop + gridH + 12;
      const chkW = CW * 0.44;
      drawCard(doc, C, M, wbY, chkW, botH, 12, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(7.5).text('CHECKLIST DA SEMANA', M + 12, wbY + 10, { characterSpacing: 1.2 });
      const wcRows = isLandscape ? 4 : 6;
      const wcStep = (botH - 32) / wcRows;
      for (let i = 0; i < wcRows; i++) {
        const ry = wbY + 30 + i * wcStep;
        drawBubble(doc, M + 16, ry, 4.1, C.fg);
        drawHairline(doc, C, M + 26, ry + 4, M + chkW - 12, ry + 4);
      }

      const nX = M + chkW + 10;
      const nW = CW - chkW - 10;
      drawCard(doc, C, nX, wbY, nW, botH, 12, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(7.5).text('NOTAS DA SEMANA', nX + 12, wbY + 10, { characterSpacing: 1.2 });
    }

    // =========================================================================
    // 7. 365 DAILY PAGES — SUPER CLEAN AGENDA + CHECKLIST GRANDE + NOTAS!
    // =========================================================================
    for (let m = 0; m < 12; m++) {
      const mNum = pad2(m + 1);
      const daysInMonth = new Date(YEAR, m + 1, 0).getDate();

      for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(YEAR, m, d);
        const dKey = dateKey(YEAR, m, d);
        const wk = dateToWeek.get(dKey);

        doc.addPage({ size: [W, H], margin: 0 });
        doc.addNamedDestination(`d_${dKey}`);
        doc.rect(0, 0, W, H).fill(C.pageBg);
        drawRightTabs(doc, C, W, H, `m_${mNum}`);

        // ---- TOP HEADER CARD ----
        const headH = isLandscape ? 62 : 76;
        drawCard(doc, C, M, M, CW, headH, 14, false);

        setSerif(doc, false);
        doc.fillColor(C.fg).fontSize(isLandscape ? 38 : 42).text(pad2(d), M + 14, M + 8);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(12).text(WEEKDAYS_FULL[dt.getDay()], M + 66, M + 16);
        setSans(doc, false);
        doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(8.5).text(`${MONTHS_PT[m]} .${mNum} • ${YEAR}`, M + 66, M + 33);
        doc.fillOpacity(1);

        const btnY = M + 12;
        drawPillButton(doc, C, M + CW - 266, btnY, 54, 18, MONTHS_SHORT[m], `m_${mNum}`, false, false);
        if (wk) {
          drawPillButton(doc, C, M + CW - 206, btnY, 64, 18, `SEM ${pad2(wk.num)}`, wk.dest, false, false);
        }
        drawPillButton(
          doc,
          C,
          M + CW - 136,
          btnY,
          124,
          18,
          '+ GOOGLE AGENDA',
          googleCalendarDayUrl(YEAR, m, d),
          true,
          true
        );

        // Interactive 7-day Mini Week Strip (Dom..Sáb)
        if (wk) {
          const stripW = isLandscape ? 256 : CW - 28;
          const stripX = isLandscape ? M + CW - stripW - 12 : M + 14;
          const stripY = isLandscape ? M + 36 : M + 52;
          const sw = stripW / 7;
          wk.days.forEach((wdDate, wi) => {
            const isToday =
              wdDate.getFullYear() === YEAR &&
              wdDate.getMonth() === m &&
              wdDate.getDate() === d;
            const sx = stripX + wi * sw;
            drawCard(doc, C, sx + 1.5, stripY, sw - 3, 18, 6, isToday);
            setSans(doc, true);
            doc.fillColor(isToday ? C.invFg : C.fg).fontSize(7);
            doc.text(
              `${WEEKDAYS_LETTER[wi]} ${pad2(wdDate.getDate())}`,
              sx + 1.5,
              stripY + 5.5,
              { width: sw - 3, align: 'center', lineBreak: false }
            );
            if (wdDate.getFullYear() === YEAR) {
              doc.goTo(sx + 1.5, stripY, sw - 3, 18, `d_${dateKey(YEAR, wdDate.getMonth(), wdDate.getDate())}`);
            }
          });
        }

        // ---- MAIN SUPER CLEAN AGENDA + BIG CHECKLIST + BOTTOM NOTES ----
        const bodyY = M + headH + 12;
        const bodyH = H - bodyY - M;
        const notesH = isLandscape ? 92 : 122;
        const mainH = bodyH - notesH - 10;
        const colGap = 12;
        const colW = (CW - colGap) / 2;
        const rightX = M + colW + colGap;

        // LEFT COLUMN: AGENDA / ROTINA DO DIA (full height, clean ruled lines, no fixed hours!)
        drawCard(doc, C, M, bodyY, colW, mainH, 14, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(8.2).text('AGENDA & ROTINA DO DIA', M + 14, bodyY + 13, { characterSpacing: 1.4 });
        setSans(doc, false);
        doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(6.5).text('horários livres', M, bodyY + 14, {
          width: colW - 14,
          align: 'right',
        });
        doc.fillOpacity(1);
        drawHairline(doc, C, M + 14, bodyY + 28, M + colW - 14, bodyY + 28, 0.45);

        const rowCount = isLandscape ? 11 : 17;
        const rowStep = (mainH - 42) / rowCount;
        for (let r = 0; r < rowCount; r++) {
          const ry = bodyY + 42 + r * rowStep;
          doc.circle(M + 18, ry - 1, 2.0).fill(C.fg);
          drawHairline(doc, C, M + 28, ry + 4, M + colW - 14, ry + 4);
        }

        // RIGHT COLUMN: 3 SEPARATE CHECKLISTS (TRABALHO | ESTUDOS VESTIBULAR | ESTUDOS IFSC)
        const cGap = isLandscape ? 6 : 8;
        const cardH = (mainH - cGap * 2) / 3;
        const cRows = isLandscape ? 4 : 6;
        const checklistBlocks = [
          { title: 'CHECKLIST • TRABALHO', sub: 'tarefas profissionais' },
          { title: 'ESTUDOS • VESTIBULAR', sub: 'revisão e exercícios' },
          { title: 'ESTUDOS • IFSC', sub: 'aulas e entregas' },
        ];

        checklistBlocks.forEach((blk, bIdx) => {
          const cy = bodyY + bIdx * (cardH + cGap);
          drawCard(doc, C, rightX, cy, colW, cardH, 14, false);
          setSans(doc, true);
          doc.fillColor(C.fg).fontSize(isLandscape ? 7.4 : 7.8).text(blk.title, rightX + 14, cy + 10, {
            characterSpacing: 1.2,
          });
          setSans(doc, false);
          doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(6.2).text(blk.sub, rightX, cy + 11, {
            width: colW - 14,
            align: 'right',
          });
          doc.fillOpacity(1);
          const headLineOffset = isLandscape ? 23 : 25;
          drawHairline(doc, C, rightX + 14, cy + headLineOffset, rightX + colW - 14, cy + headLineOffset, 0.45);

          const startOffset = headLineOffset + (isLandscape ? 13 : 14);
          const avail = cardH - startOffset - 8;
          const step = avail / cRows;
          for (let r = 0; r < cRows; r++) {
            const ry = cy + startOffset + r * step;
            drawBubble(doc, rightX + 20, ry - 1, isLandscape ? 4.3 : 4.7, C.fg);
            drawHairline(doc, C, rightX + 32, ry + 4, rightX + colW - 14, ry + 4);
          }
        });

        // BOTTOM STRIP: NOTAS DO DIA (100% LISO, ZERO GRID!)
        const notesY = bodyY + mainH + 10;
        drawCard(doc, C, M, notesY, CW, notesH, 14, false);
        setSans(doc, true);
        doc.fillColor(C.fg).fontSize(7.8).text('NOTAS & LEMBRETES DO DIA', M + 14, notesY + 12, { characterSpacing: 1.4 });
      }
    }

    // =========================================================================
    // 8. NEW DEDICATED SECTION: COLÉGIO — NOTAS & FALTAS (1º & 2º SEMESTRE EDITÁVEL!)
    // =========================================================================
    drawSchoolSemesterPage(doc, C, W, H, M, CW, isLandscape, 1);
    drawSchoolSemesterPage(doc, C, W, H, M, CW, isLandscape, 2);

    // =========================================================================
    // 9. EXTRA SECTIONS (Finanças, Hábitos, Leituras, Viagens, Cadernos)
    // =========================================================================
    // 9A. Finanças Anual
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('finances');
    doc.rect(0, 0, W, H).fill(C.pageBg);
    drawRightTabs(doc, C, W, H, 'finances');
    drawPageHeader(doc, C, M, CW, 'CONTROLE FINANCEIRO • 2027', 'Finanças', [
      { label: 'ÍNDICE', dest: 'index', isUrl: false, inverted: false, w: 72 },
    ]);

    const fTop = M + 58;
    const sumW = (CW - 20) / 3;
    ['ENTRADAS (R$)', 'SAÍDAS (R$)', 'SALDO / RESERVA (R$)'].forEach((lbl, idx) => {
      const sx = M + idx * (sumW + 10);
      drawCard(doc, C, sx, fTop, sumW, 50, 12, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(7.5).text(lbl, sx + 12, fTop + 10, { characterSpacing: 1 });
    });

    const fTblY = fTop + 62;
    const fTblH = H - fTblY - M;
    drawCard(doc, C, M, fTblY, CW, fTblH, 14, false);
    setSans(doc, true);
    doc.fillColor(C.fg).fontSize(7.5);
    doc.text('PAGO', M + 12, fTblY + 12);
    doc.text('DATA', M + 48, fTblY + 12);
    doc.text('DESCRIÇÃO', M + 105, fTblY + 12);
    doc.text('CATEGORIA', M + CW - 190, fTblY + 12);
    doc.text('VALOR (R$)', M + CW - 88, fTblY + 12);
    drawHairline(doc, C, M + 12, fTblY + 25, M + CW - 12, fTblY + 25, 0.45);
    const fRows = Math.floor((fTblH - 36) / 26);
    for (let r = 0; r < fRows; r++) {
      const ry = fTblY + 40 + r * 26;
      drawBubble(doc, M + 22, ry - 2, 4.5, C.fg);
      drawHairline(doc, C, M + 12, ry + 6, M + CW - 12, ry + 6);
    }

    // 9B. Hábitos
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('habits');
    doc.rect(0, 0, W, H).fill(C.pageBg);
    drawRightTabs(doc, C, W, H, 'index');
    drawPageHeader(doc, C, M, CW, 'CONSTÂNCIA & ROTINA • 2027', 'Rastreador de Hábitos', [
      { label: 'ÍNDICE', dest: 'index', isUrl: false, inverted: false, w: 72 },
    ]);
    drawMonthlyHabitBox(doc, C, M, M + 60, CW, H - M * 2 - 60, 31, 14);

    // 9C. Minhas Leituras
    doc.addPage({ size: [W, H], margin: 0 });
    doc.addNamedDestination('readings');
    doc.rect(0, 0, W, H).fill(C.pageBg);
    drawRightTabs(doc, C, W, H, 'index');
    drawPageHeader(doc, C, M, CW, 'ESTANTE • 2027', 'Minhas Leituras', [
      { label: 'ÍNDICE', dest: 'index', isUrl: false, inverted: false, w: 72 },
    ]);
    const bTop = M + 60;
    const bCols = isLandscape ? 3 : 2;
    const bRows = isLandscape ? 3 : 4;
    const bGap = 10;
    const bW = (CW - bGap * (bCols - 1)) / bCols;
    const bH = (H - bTop - M - bGap * (bRows - 1)) / bRows;
    for (let i = 0; i < bCols * bRows; i++) {
      const bx = M + (i % bCols) * (bW + bGap);
      const by = bTop + Math.floor(i / bCols) * (bH + bGap);
      drawCard(doc, C, bx, by, bW, bH, 12, false);
      setSans(doc, true);
      doc.fillColor(C.fg).fontSize(7.2).text('TÍTULO:', bx + 12, by + 12);
      doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(7).text('AUTOR(A):', bx + 12, by + 32);
      doc.text('AVALIAÇÃO:', bx + 12, by + 52);
      doc.fillOpacity(1);
      for (let s = 0; s < 5; s++) drawBubble(doc, bx + 68 + s * 14, by + 55, 4.2, C.fg);
      for (let ln = 0; ln < 3; ln++) {
        const ly = by + 76 + ln * 20;
        if (ly > by + bH - 10) break;
        drawHairline(doc, C, bx + 12, ly, bx + bW - 12, ly);
      }
    }

    doc.end();
    stream.on('finish', () => resolve());
    stream.on('error', reject);
  });
}

// ===== HELPER: SCHOOL GRADES & ABSENCES PER SEMESTER (100% EDITABLE SUBJECTS) =====
function drawSchoolSemesterPage(doc, C, W, H, M, CW, isLandscape, semNum) {
  doc.addPage({ size: [W, H], margin: 0 });
  doc.addNamedDestination(`school_s${semNum}`);
  doc.rect(0, 0, W, H).fill(C.pageBg);
  drawRightTabs(doc, C, W, H, 'school');

  drawPageHeader(
    doc,
    C,
    M,
    CW,
    `CONTROLE ESCOLAR • MATÉRIAS EDITÁVEIS • ${YEAR}`,
    `Notas & Faltas • ${semNum}º Semestre`,
    [
      { label: '1º SEMESTRE', dest: 'school_s1', isUrl: false, inverted: semNum === 1, w: 82 },
      { label: '2º SEMESTRE', dest: 'school_s2', isUrl: false, inverted: semNum === 2, w: 82 },
    ]
  );

  const tblY = M + 56;
  const botH = isLandscape ? 115 : 165;
  const tblH = H - tblY - botH - M - 12;
  drawCard(doc, C, M, tblY, CW, tblH, 14, false);

  // Table columns (proportional to CW so it works in BOTH Vertical and Horizontal!)
  const pad = 12;
  const innerW = CW - pad * 2;
  const colSubjectW = innerW * 0.30;
  const colGradeW = innerW * 0.085; // N1, N2, N3, Trab, Média (5 cols = 42.5%)
  const colAbsW = innerW * 0.225; // Faltas (bolinhas + total)
  const colStatusW = innerW * 0.05; // Aprov. ○

  const xSub = M + pad;
  const xN1 = xSub + colSubjectW;
  const xN2 = xN1 + colGradeW;
  const xN3 = xN2 + colGradeW;
  const xTr = xN3 + colGradeW;
  const xMed = xTr + colGradeW;
  const xAbs = xMed + colGradeW;
  const xOk = xAbs + colAbsW;

  // Header labels
  const headY = tblY + 12;
  setSans(doc, true);
  doc.fillColor(C.fg).fontSize(7.2);
  doc.text('MATÉRIA (ESCREVA AQUI)', xSub + 2, headY, { width: colSubjectW - 4 });
  doc.text('N1', xN1, headY, { width: colGradeW, align: 'center' });
  doc.text('N2', xN2, headY, { width: colGradeW, align: 'center' });
  doc.text('N3', xN3, headY, { width: colGradeW, align: 'center' });
  doc.text('TRAB', xTr, headY, { width: colGradeW, align: 'center' });
  doc.text('MÉDIA', xMed, headY, { width: colGradeW, align: 'center' });
  doc.text('FALTAS (PINTE)', xAbs, headY, { width: colAbsW, align: 'center' });
  doc.text('OK', xOk, headY, { width: colStatusW, align: 'center' });

  const headerLineY = tblY + 26;
  drawHairline(doc, C, M + pad, headerLineY, M + CW - pad, headerLineY, 0.5);

  const subjectRows = isLandscape ? 10 : 14;
  const rStep = (tblH - 34) / subjectRows;

  // Subtle vertical column dividers
  [xN1, xN2, xN3, xTr, xMed, xAbs, xOk].forEach((vx) => {
    drawHairline(doc, C, vx, tblY + 8, vx, tblY + tblH - 8, 0.22);
  });

  // 8 fillable absence bubbles per subject (compact & easy to tap/color with S Pen)
  const absBubbles = isLandscape ? 10 : 8;
  const absPad = 8;
  const absSpan = colAbsW - absPad * 2;
  const absGap = absSpan / absBubbles;

  for (let r = 0; r < subjectRows; r++) {
    const rowTop = headerLineY + r * rStep;
    const midY = rowTop + rStep * 0.52;
    if (r > 0) {
      drawHairline(doc, C, M + pad, rowTop, M + CW - pad, rowTop, 0.28);
    }
    // Absence bubbles
    for (let b = 0; b < absBubbles; b++) {
      const bx = xAbs + absPad + b * absGap + absGap / 2;
      drawBubble(doc, bx, midY, isLandscape ? 4.0 : 3.6, C.fg, 0.8);
    }
    // Passed / Completed bubble
    drawBubble(doc, xOk + colStatusW / 2, midY, 4.3, C.fg, 0.85);
  }

  // Bottom row: Provas / Trabalhos importantes + Observações do Semestre
  const bY = tblY + tblH + 12;
  const halfW = (CW - 10) / 2;
  drawCard(doc, C, M, bY, halfW, botH, 12, false);
  setSans(doc, true);
  doc.fillColor(C.fg).fontSize(7.5).text('DATAS DE PROVAS & ENTREGAS', M + 12, bY + 10, { characterSpacing: 1.2 });
  const pRows = isLandscape ? 3 : 5;
  const pStep = (botH - 32) / pRows;
  for (let i = 0; i < pRows; i++) {
    const ry = bY + 32 + i * pStep;
    drawBubble(doc, M + 17, ry, 4, C.fg);
    drawHairline(doc, C, M + 28, ry + 4, M + halfW - 12, ry + 4);
  }

  drawCard(doc, C, M + halfW + 10, bY, halfW, botH, 12, false);
  setSans(doc, true);
  doc.fillColor(C.fg).fontSize(7.5).text(`OBSERVAÇÕES DO ${semNum}º SEMESTRE`, M + halfW + 22, bY + 10, { characterSpacing: 1.2 });
}

function drawMonthlyFinanceBlock(doc, C, x, y, w, h) {
  drawCard(doc, C, x, y, w, h, 12, false);
  setSans(doc, true);
  doc.fillColor(C.fg).fontSize(7.6).text('CONTROLE FINANCEIRO DO MÊS', x + 12, y + 10, { characterSpacing: 1.2 });

  // 3 mini summary boxes (Entradas / Saídas / Saldo)
  const sY = y + 26;
  const sH = 26;
  const sW = (w - 24 - 16) / 3;
  ['ENTRADAS: R$', 'SAÍDAS: R$', 'SALDO: R$'].forEach((lbl, idx) => {
    const bx = x + 12 + idx * (sW + 8);
    drawCard(doc, C, bx, sY, sW, sH, 8, false);
    setSans(doc, true);
    doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(6.5).text(lbl, bx + 8, sY + 9);
    doc.fillOpacity(1);
  });

  // Clean accounts table with ○ paid bubble
  const tY = sY + sH + 10;
  setSans(doc, true);
  doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(6.4);
  doc.text('PAGO', x + 12, tY);
  doc.text('DESCRIÇÃO / CONTA', x + 42, tY);
  doc.text('VALOR (R$)', x + w - 72, tY);
  doc.fillOpacity(1);
  drawHairline(doc, C, x + 12, tY + 11, x + w - 12, tY + 11, 0.4);

  const avail = h - (tY + 16 - y) - 6;
  const rows = Math.max(4, Math.floor(avail / 22));
  const step = avail / rows;
  for (let r = 0; r < rows; r++) {
    const ry = tY + 22 + r * step;
    drawBubble(doc, x + 21, ry - 1, 3.9, C.fg);
    drawHairline(doc, C, x + 34, ry + 4, x + w - 12, ry + 4);
  }
}

function drawMonthlyHabitBox(doc, C, x, y, w, h, daysInMonth, rowsCount = 5) {
  drawCard(doc, C, x, y, w, h, 12, false);
  setSans(doc, true);
  doc.fillColor(C.fg).fontSize(7.4).text('HÁBITOS', x + 10, y + 9, { characterSpacing: 1.2 });

  const labelW = 78;
  const gridX = x + labelW;
  const gridW = w - labelW - 10;
  const colW = gridW / daysInMonth;

  setSans(doc, false);
  doc.fillColor(C.fg).fillOpacity(C.mutedOpacity).fontSize(5.5);
  for (let d = 1; d <= daysInMonth; d++) {
    doc.text(String(d), gridX + (d - 1) * colW, y + 9, { width: colW, align: 'center', lineBreak: false });
  }
  doc.fillOpacity(1);

  const startY = y + 22;
  const rowH = (h - 28) / rowsCount;
  for (let r = 0; r <= rowsCount; r++) {
    const ry = startY + r * rowH;
    drawHairline(doc, C, x + 8, ry, x + w - 10, ry, 0.35);
  }
  for (let d = 0; d <= daysInMonth; d++) {
    const dx = gridX + d * colW;
    drawHairline(doc, C, dx, startY, dx, startY + rowH * rowsCount, 0.35);
  }
}

function drawMonthlyChecklistBox(doc, C, x, y, w, h) {
  drawCard(doc, C, x, y, w, h, 12, false);
  setSans(doc, true);
  doc.fillColor(C.fg).fontSize(7.4).text('CHECKLIST DO MÊS', x + 12, y + 9, { characterSpacing: 1.3 });
  const rows = Math.max(3, Math.floor((h - 28) / 20));
  const step = (h - 28) / rows;
  for (let r = 0; r < rows; r++) {
    const ry = y + 28 + r * step;
    drawBubble(doc, x + 17, ry, 4.1, C.fg);
    drawHairline(doc, C, x + 28, ry + 4, x + w - 12, ry + 4);
  }
}

async function main() {
  const onlyDarkVertical = process.argv.includes('--test-dark-vertical');
  const root = path.resolve(process.cwd());
  const pubDir = path.join(root, 'public');
  fs.mkdirSync(pubDir, { recursive: true });

  const targets = onlyDarkVertical
    ? [{ orientation: 'vertical', mode: 'dark', name: 'Planner_2027_SamsungNotes_Escuro_Vertical.pdf' }]
    : [
        { orientation: 'vertical', mode: 'dark', name: 'Planner_2027_SamsungNotes_Escuro_Vertical.pdf' },
        { orientation: 'horizontal', mode: 'dark', name: 'Planner_2027_SamsungNotes_Escuro_Horizontal.pdf' },
        { orientation: 'vertical', mode: 'light', name: 'Planner_2027_SamsungNotes_Vertical.pdf' },
        { orientation: 'horizontal', mode: 'light', name: 'Planner_2027_SamsungNotes_Horizontal.pdf' },
      ];

  for (const t of targets) {
    const pubPath = path.join(pubDir, t.name);
    const rootPath = path.join(root, t.name);
    console.log(`Gerando ${t.name}...`);
    await generatePlannerPdf(t.orientation, t.mode, pubPath);
    fs.copyFileSync(pubPath, rootPath);
    const mb = (fs.statSync(pubPath).size / (1024 * 1024)).toFixed(2);
    console.log(`  OK (${mb} MB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
