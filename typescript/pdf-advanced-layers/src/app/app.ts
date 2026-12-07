import { Button } from '@syncfusion/ej2-buttons';
import {
    PdfDocument, PdfPageSettings, PdfMargins, PdfPage, PdfGraphics, PdfBrush, PdfPen, PdfFontFamily,
    PdfFontStyle, PdfStandardFont, PdfStringFormat, PdfTextAlignment, PdfDashStyle, PdfLineCap, PdfLineJoin,
    PdfLayer, PdfLayerGroup, PdfLayerCollection, PdfLayerRadioGroup
} from '@syncfusion/ej2-pdf';

type Rgb = { r: number, g: number, b: number };
type Pt = { x: number, y: number };
type Rect = { x: number, y: number, width: number, height: number };

const rgb = (r: number, g: number, b: number): Rgb => ({ r, g, b });
const pt = (p: number[]): Pt => ({ x: p[0], y: p[1] });
const rect = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });
const solid = (c: Rgb, w: number = 1): PdfPen => new PdfPen(c, w);
const dashed = (c: Rgb, w: number, pattern: number[], cap: PdfLineCap = PdfLineCap.flat): PdfPen =>
    new PdfPen(c, w, { dashStyle: PdfDashStyle.custom, dashPattern: pattern, lineCap: cap });
const fill = (c: Rgb): PdfBrush => new PdfBrush(c);

// ---------- Site data shared by several layers ----------
const SITE = { left: 20, top: 50, right: 680, bottom: 630 };
const BUILDINGS: Rect[] = [
    rect(250, 250, 200, 146),   // main building + lobby
    rect(480, 100, 140, 90),    // conference center
    rect(70, 92, 110, 98),      // cafeteria + seating
    rect(70, 440, 160, 150)     // parking garage
];
const POND: Rect = rect(500, 520, 120, 75);
const ROADS: number[][][] = [
    [[350, 630], [350, 400]],
    [[350, 505], [230, 505]],
    [[350, 450], [560, 450], [560, 300], [680, 300]],
    [[560, 300], [560, 190]],
    [[300, 50], [300, 220], [125, 220], [125, 190]]
];

const distanceToSegment = (p: Pt, a: number[], b: number[]): number => {
    const dx: number = b[0] - a[0];
    const dy: number = b[1] - a[1];
    const len: number = dx * dx + dy * dy;
    const t: number = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / len));
    return Math.hypot(p.x - (a[0] + t * dx), p.y - (a[1] + t * dy));
};
const inRect = (p: Pt, r: Rect, pad: number): boolean =>
    p.x > r.x - pad && p.x < r.x + r.width + pad && p.y > r.y - pad && p.y < r.y + r.height + pad;

const polyline = (g: PdfGraphics, pen: PdfPen, pts: number[][]): void => {
    for (let i: number = 0; i < pts.length - 1; i++) {
        g.drawLine(pen, pt(pts[i]), pt(pts[i + 1]));
    }
};

const centered: PdfStringFormat = new PdfStringFormat(PdfTextAlignment.center);
const fonts = {
    title: new PdfStandardFont(PdfFontFamily.helvetica, 18, PdfFontStyle.bold),
    heading: new PdfStandardFont(PdfFontFamily.helvetica, 10, PdfFontStyle.bold),
    label: new PdfStandardFont(PdfFontFamily.helvetica, 8, PdfFontStyle.bold),
    small: new PdfStandardFont(PdfFontFamily.helvetica, 6.5),
    tiny: new PdfStandardFont(PdfFontFamily.helvetica, 5.5)
};
const ink: PdfBrush = fill(rgb(33, 37, 41));
const grey: PdfBrush = fill(rgb(90, 100, 110));

const text = (g: PdfGraphics, value: string, font: PdfStandardFont, x: number, y: number, brush: PdfBrush = ink): void => {
    g.drawString(value, font, rect(x, y, 0, 0), brush);
};
// Draws text centred horizontally within the span starting at x.
const textC = (g: PdfGraphics, value: string, font: PdfStandardFont, x: number, y: number, width: number, brush: PdfBrush = ink): void => {
    g.drawString(value, font, rect(x, y, width, 0), brush, centered);
};

const arrowHead = (g: PdfGraphics, from: Pt, to: Pt, size: number, brush: PdfBrush, pen: PdfPen): void => {
    const angle: number = Math.atan2(to.y - from.y, to.x - from.x);
    const p1: Pt = { x: to.x - size * Math.cos(angle - 0.45), y: to.y - size * Math.sin(angle - 0.45) };
    const p2: Pt = { x: to.x - size * Math.cos(angle + 0.45), y: to.y - size * Math.sin(angle + 0.45) };
    g.drawPolygon([to, p1, p2], pen, brush);
};

// ---------- Layer drawing functions ----------
const drawPropertyBoundary = (g: PdfGraphics): void => {
    const edge: Rgb = rgb(40, 50, 60);
    // Site ground and perimeter (chamfered north-east corner)
    const outline: Pt[] = [
        { x: SITE.left, y: SITE.top }, { x: SITE.right - 20, y: SITE.top }, { x: SITE.right, y: SITE.top + 20 },
        { x: SITE.right, y: SITE.bottom }, { x: SITE.left, y: SITE.bottom }
    ];
    g.drawPolygon(outline, new PdfPen(edge, 3, { dashStyle: PdfDashStyle.custom, dashPattern: [14, 3, 3, 3], lineJoin: PdfLineJoin.miter }), fill(rgb(246, 248, 243)));
    g.drawRectangle(rect(SITE.left + 6, SITE.top + 6, SITE.right - SITE.left - 12, SITE.bottom - SITE.top - 12), solid(rgb(150, 160, 170), 0.5));

    // Header
    text(g, 'GLOBAL TECH CAMPUS', fonts.title, 20, 8);
    text(g, 'MASTER SITE PLAN', fonts.heading, 22, 31, grey);
    g.drawLine(solid(edge, 1.5), { x: 20, y: 46 }, { x: 880, y: 46 });
    textC(g, 'Sheet A-101  |  Rev. C  |  Office Campus Master Plan', fonts.small, 600, 14, 280, grey);

    // Boundary labels
    textC(g, 'NORTH BOUNDARY  -  L = 660.00 m', fonts.small, SITE.left, SITE.top - 9, SITE.right - SITE.left, grey);
    textC(g, 'SOUTH BOUNDARY  -  L = 660.00 m', fonts.small, SITE.left, SITE.bottom + 5, SITE.right - SITE.left, grey);
    g.save();
    g.translateTransform({ x: 10, y: 440 });
    g.rotateTransform(-90);
    textC(g, 'WEST BOUNDARY  -  L = 580.00 m', fonts.small, 0, 0, 200, grey);
    g.restore();
    g.save();
    g.translateTransform({ x: 690, y: 440 });
    g.rotateTransform(-90);
    textC(g, 'EAST BOUNDARY', fonts.small, 0, 0, 200, grey);
    g.restore();

    // Coordinate markers at the corners
    const markers: { p: number[], label: string, dx: number, dy: number }[] = [
        { p: [SITE.left, SITE.top], label: 'N 5000 / E 5000', dx: 10, dy: 8 },
        { p: [SITE.right, SITE.top + 20], label: 'N 5000 / E 5660', dx: -62, dy: 8 },
        { p: [SITE.right, SITE.bottom], label: 'N 4420 / E 5660', dx: -62, dy: -14 },
        { p: [SITE.left, SITE.bottom], label: 'N 4420 / E 5000', dx: 10, dy: -14 }
    ];
    markers.forEach((m: { p: number[], label: string, dx: number, dy: number }): void => {
        const p: Pt = pt(m.p);
        g.drawEllipse(rect(p.x - 4, p.y - 4, 8, 8), solid(rgb(198, 40, 40), 1), fill(rgb(255, 255, 255)));
        g.drawLine(solid(rgb(198, 40, 40), 0.75), { x: p.x - 8, y: p.y }, { x: p.x + 8, y: p.y });
        g.drawLine(solid(rgb(198, 40, 40), 0.75), { x: p.x, y: p.y - 8 }, { x: p.x, y: p.y + 8 });
        text(g, m.label, fonts.tiny, p.x + m.dx, p.y + m.dy, fill(rgb(198, 40, 40)));
    });

    // Title block (right-hand column, below the legend)
    g.drawRectangle(rect(695, 470, 185, 160), solid(edge, 1.25), fill(rgb(255, 255, 255)));
    g.drawLine(solid(edge, 0.75), { x: 695, y: 500 }, { x: 880, y: 500 });
    g.drawLine(solid(edge, 0.75), { x: 695, y: 580 }, { x: 880, y: 580 });
    textC(g, 'GLOBAL TECH CAMPUS', fonts.heading, 695, 482, 185);
    textC(g, 'MASTER SITE PLAN', fonts.label, 695, 548, 185);
    textC(g, 'Scale 1 : 2000   (units in metres)', fonts.small, 695, 560, 185);
    textC(g, 'Drawn by: Planning Office   |   Status: Approved', fonts.tiny, 695, 570, 185, grey);
    textC(g, 'The Property Boundary layer is locked.', fonts.tiny, 695, 590, 185, grey);
    textC(g, 'Toggle the other layers in the Layers panel.', fonts.tiny, 695, 600, 185, grey);

    // North arrow
    const cx: number = 730;
    const cy: number = 532;
    g.drawEllipse(rect(cx - 13, cy - 13, 26, 26), solid(edge, 0.75));
    g.drawPolygon([{ x: cx, y: cy - 12 }, { x: cx + 5, y: cy + 7 }, { x: cx, y: cy + 3 }, { x: cx - 5, y: cy + 7 }], solid(edge, 0.5), fill(edge));
    text(g, 'N', fonts.label, cx - 3, cy - 25);
    // Scale bar
    for (let i: number = 0; i < 4; i++) {
        g.drawRectangle(rect(775 + i * 22, 525, 22, 5), solid(edge, 0.5), fill(i % 2 === 0 ? edge : rgb(255, 255, 255)));
    }
    text(g, '0', fonts.tiny, 775, 533);
    text(g, '200 m', fonts.tiny, 850, 533);
};

const drawMainBuilding = (g: PdfGraphics): void => {
    const outline: PdfPen = solid(rgb(38, 50, 56), 2.5);
    g.drawRectangle(rect(250, 250, 200, 130), outline, fill(rgb(176, 190, 197)));
    const section: PdfPen = solid(rgb(84, 110, 122), 1);
    [258, 322, 386].forEach((x: number): void => g.drawRectangle(rect(x, 258, 56, 50), section, fill(rgb(207, 216, 220))));
    g.drawRectangle(rect(258, 316, 56, 56), section, fill(rgb(207, 216, 220)));
    g.drawRectangle(rect(386, 316, 56, 56), section, fill(rgb(207, 216, 220)));
    g.drawEllipse(rect(322, 316, 56, 56), solid(rgb(0, 121, 107), 1.5), fill(rgb(178, 223, 219)));
    textC(g, 'ATRIUM', fonts.tiny, 322, 340, 56, fill(rgb(0, 77, 64)));
    ['Wing A', 'Core', 'Wing B'].forEach((n: string, i: number): void => textC(g, n, fonts.tiny, 258 + i * 64, 280, 56));
    textC(g, 'Open Office', fonts.tiny, 258, 340, 56);
    textC(g, 'Labs', fonts.tiny, 386, 340, 56);
    // Entrance lobby
    g.drawRectangle(rect(320, 380, 60, 16), outline, fill(rgb(255, 224, 130)));
    textC(g, 'LOBBY', fonts.tiny, 320, 385, 60);
    textC(g, 'MAIN OFFICE BUILDING', fonts.label, 250, 232, 200);
    textC(g, 'Headquarters  |  6 floors', fonts.tiny, 250, 242, 200, fill(rgb(84, 110, 122)));
};

const drawConferenceCenter = (g: PdfGraphics): void => {
    const purple: Rgb = rgb(74, 20, 140);
    g.drawRectangle(rect(480, 100, 140, 90), solid(purple, 2.5), fill(rgb(209, 196, 233)));
    ['Hall A', 'Hall B', 'Hall C'].forEach((n: string, i: number): void => {
        g.drawRectangle(rect(488 + i * 44, 110, 40, 48), solid(purple, 1), fill(rgb(237, 231, 246)));
        textC(g, n, fonts.tiny, 488 + i * 44, 130, 40, fill(purple));
    });
    g.drawRectangle(rect(488, 164, 124, 18), solid(purple, 1), fill(rgb(179, 157, 219)));
    textC(g, 'Foyer', fonts.tiny, 488, 170, 124);
    textC(g, 'CONFERENCE CENTER', fonts.label, 480, 86, 140, fill(purple));
};

const drawCafeteria = (g: PdfGraphics): void => {
    const orange: Rgb = rgb(230, 81, 0);
    g.drawRectangle(rect(70, 120, 110, 70), solid(orange, 2.5), fill(rgb(255, 224, 178)));
    g.drawRectangle(rect(78, 128, 50, 54), solid(orange, 1), fill(rgb(255, 243, 224)));
    textC(g, 'Kitchen', fonts.tiny, 78, 150, 50);
    g.drawRectangle(rect(132, 128, 40, 54), solid(orange, 1), fill(rgb(255, 243, 224)));
    textC(g, 'Dining', fonts.tiny, 132, 150, 40);
    // Outdoor seating
    g.drawRectangle(rect(70, 92, 110, 24), dashed(orange, 1, [4, 2]));
    for (let i: number = 0; i < 5; i++) {
        const x: number = 82 + i * 22;
        g.drawEllipse(rect(x, 98, 10, 10), solid(orange, 0.75), fill(rgb(255, 183, 77)));
        [[x - 4, 101], [x + 11, 101]].forEach((c: number[]): void => g.drawEllipse(rect(c[0], c[1], 3, 3), fill(rgb(121, 85, 72))));
    }
    textC(g, 'CAFETERIA / FOOD COURT', fonts.label, 40, 196, 170, fill(orange));
    textC(g, 'Outdoor seating', fonts.tiny, 70, 85, 110, fill(orange));
};

const drawParkingGarage = (g: PdfGraphics): void => {
    g.drawRectangle(rect(70, 440, 160, 150), solid(rgb(66, 66, 66), 2.5), fill(rgb(189, 189, 189)));
    const line: PdfPen = solid(rgb(255, 255, 255), 1);
    const carColors: Rgb[] = [rgb(198, 40, 40), rgb(21, 101, 192), rgb(251, 192, 45), rgb(46, 125, 50), rgb(55, 71, 79), rgb(106, 27, 154)];
    [452, 548].forEach((y: number, row: number): void => {
        for (let i: number = 0; i <= 8; i++) {
            g.drawLine(line, { x: 78 + i * 18, y: y }, { x: 78 + i * 18, y: y + 30 });
        }
        for (let i: number = 0; i < 8; i++) {
            if ((i * 3 + row * 2) % 4 !== 0) {
                const c: Rgb = carColors[(i + row * 3) % carColors.length];
                g.drawRectangle(rect(82 + i * 18, y + 5, 10, 20), solid(rgb(33, 33, 33), 0.5), fill(c));
                g.drawRectangle(rect(84 + i * 18, y + 9, 6, 6), fill(rgb(224, 247, 250)));
            }
        }
    });
    g.drawLine(dashed(rgb(255, 214, 0), 1.5, [8, 5]), { x: 78, y: 515 }, { x: 222, y: 515 });
    arrowHead(g, { x: 190, y: 525 }, { x: 222, y: 525 }, 7, fill(rgb(255, 255, 255)), solid(rgb(255, 255, 255), 0.5));
    textC(g, 'PARKING GARAGE P1', fonts.label, 70, 431, 160, fill(rgb(66, 66, 66)));
    textC(g, '4 levels  |  320 spaces', fonts.tiny, 70, 593, 160, fill(rgb(66, 66, 66)));
    textC(g, 'Bay A', fonts.tiny, 78, 488, 144);
    textC(g, 'Bay B', fonts.tiny, 78, 584 - 2, 144);
};

const drawGardens = (g: PdfGraphics): void => {
    const lawn: PdfBrush = fill(rgb(174, 213, 129));
    const path: PdfPen = solid(rgb(215, 204, 175), 4);
    // North formal garden
    g.drawRectangle(rect(330, 70, 110, 100), solid(rgb(85, 139, 47), 1.5), lawn);
    g.drawRectangle(rect(340, 80, 90, 80), solid(rgb(124, 179, 66), 1), fill(rgb(197, 225, 165)));
    g.drawLine(path, { x: 385, y: 70 }, { x: 385, y: 170 });
    g.drawLine(path, { x: 330, y: 120 }, { x: 440, y: 120 });
    const flowers: Rgb[] = [rgb(233, 30, 99), rgb(255, 193, 7), rgb(156, 39, 176), rgb(255, 87, 34)];
    [[355, 95], [415, 95], [355, 145], [415, 145]].forEach((c: number[], i: number): void => {
        g.drawEllipse(rect(c[0] - 12, c[1] - 9, 24, 18), solid(rgb(85, 139, 47), 0.75), fill(rgb(129, 199, 132)));
        for (let k: number = 0; k < 6; k++) {
            const a: number = k * Math.PI / 3;
            g.drawEllipse(rect(c[0] + 5 * Math.cos(a) - 2, c[1] + 4 * Math.sin(a) - 2, 4, 4), fill(flowers[(i + k) % flowers.length]));
        }
    });
    textC(g, 'North Garden', fonts.tiny, 330, 172, 110, fill(rgb(27, 94, 32)));

    // Entrance plaza garden (polygon)
    const plaza: Pt[] = [{ x: 380, y: 480 }, { x: 470, y: 470 }, { x: 495, y: 540 }, { x: 460, y: 610 }, { x: 380, y: 610 }];
    g.drawPolygon(plaza, solid(rgb(85, 139, 47), 1.5), lawn);
    g.drawLine(solid(rgb(215, 204, 175), 3), { x: 380, y: 545 }, { x: 490, y: 545 });
    [[400, 580], [440, 585], [415, 500]].forEach((c: number[], i: number): void => {
        g.drawEllipse(rect(c[0] - 14, c[1] - 10, 28, 20), solid(rgb(194, 24, 91), 0.75), fill(rgb(244, 143, 177)));
        g.drawEllipse(rect(c[0] - 6, c[1] - 4, 12, 8), fill(flowers[(i + 1) % flowers.length]));
    });
    textC(g, 'Entrance Plaza', fonts.tiny, 380, 612, 110, fill(rgb(27, 94, 32)));

    // East lawn
    g.drawRectangle(rect(468, 235, 76, 70), solid(rgb(85, 139, 47), 1.5), lawn);
    g.drawEllipse(rect(480, 247, 52, 46), solid(rgb(124, 179, 66), 1), fill(rgb(220, 237, 200)));
    g.drawLine(solid(rgb(215, 204, 175), 3), { x: 468, y: 270 }, { x: 544, y: 270 });
    textC(g, 'East Lawn', fonts.tiny, 468, 307, 76, fill(rgb(27, 94, 32)));
};

const drawTrees = (g: PdfGraphics): void => {
    // Deterministic pseudo-random generator so every run produces the same plan.
    let seed: number = 20240611;
    const random = (): number => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
    const keepClear: Rect[] = BUILDINGS.concat([POND, rect(330, 70, 110, 100), rect(380, 470, 115, 140), rect(468, 235, 76, 70),
        rect(630, 530, 50, 60), rect(30, 395, 60, 60), rect(480, 380, 40, 40)]);
    const placed: Pt[] = [];
    let attempts: number = 0;
    while (placed.length < 48 && attempts < 4000) {
        attempts++;
        const p: Pt = { x: 40 + random() * 620, y: 75 + random() * 530 };
        const blocked: boolean = keepClear.some((r: Rect): boolean => inRect(p, r, 18)) ||
            ROADS.some((r: number[][]): boolean => r.slice(1).some((b: number[], i: number): boolean => distanceToSegment(p, r[i], b) < 22)) ||
            placed.some((o: Pt): boolean => Math.hypot(o.x - p.x, o.y - p.y) < 30);
        if (!blocked) {
            placed.push(p);
        }
    }
    const greens: Rgb[] = [rgb(46, 125, 50), rgb(56, 142, 60), rgb(27, 94, 32), rgb(67, 160, 71)];
    placed.forEach((p: Pt, i: number): void => {
        const r: number = 8 + random() * 6;
        g.drawEllipse(rect(p.x - r + 2, p.y - r + 3, 2 * r, 2 * r), fill(rgb(190, 205, 180)));
        g.drawEllipse(rect(p.x - r, p.y - r, 2 * r, 2 * r), solid(rgb(27, 94, 32), 0.75), fill(greens[i % greens.length]));
        g.drawEllipse(rect(p.x - r * 0.55, p.y - r * 0.6, r * 0.7, r * 0.6), fill(rgb(129, 199, 132)));
        g.drawEllipse(rect(p.x - 1.2, p.y - 1.2, 2.4, 2.4), fill(rgb(93, 64, 55)));
    });
    text(g, 'Tree canopy (' + placed.length + ' trees)', fonts.tiny, 30, 78, fill(rgb(27, 94, 32)));
};

const drawWaterFeatures = (g: PdfGraphics): void => {
    const deep: Rgb = rgb(21, 101, 192);
    const light: Rgb = rgb(129, 212, 250);
    // Decorative channels (Bezier curves)
    const channel1: Pt[] = [{ x: 520, y: 535 }, { x: 490, y: 500 }, { x: 460, y: 540 }, { x: 436, y: 505 }];
    const channel2: Pt[] = [{ x: 618, y: 560 }, { x: 640, y: 580 }, { x: 650, y: 540 }, { x: 670, y: 585 }];
    [channel1, channel2].forEach((c: Pt[]): void => {
        g.drawBezier(c[0], c[1], c[2], c[3], solid(deep, 7));
        g.drawBezier(c[0], c[1], c[2], c[3], solid(light, 4));
    });
    // Pond with island
    g.drawEllipse(POND, solid(deep, 2), fill(rgb(100, 181, 246)));
    g.drawEllipse(rect(515, 535, 90, 45), solid(rgb(66, 165, 245), 1), fill(rgb(144, 202, 249)));
    g.drawEllipse(rect(545, 548, 28, 18), solid(rgb(85, 139, 47), 1), fill(rgb(174, 213, 129)));
    for (let i: number = 0; i < 3; i++) {
        g.drawArc(rect(520 + i * 4, 538 + i * 3, 30 - i * 6, 14), 200, 120, solid(rgb(255, 255, 255), 0.75));
    }
    textC(g, 'REFLECTING POND', fonts.tiny, 500, 600, 120, fill(deep));
    // Fountain
    g.drawEllipse(rect(420, 484, 32, 32), solid(deep, 2), fill(rgb(179, 229, 252)));
    g.drawEllipse(rect(428, 492, 16, 16), solid(deep, 1), fill(rgb(100, 181, 246)));
    for (let k: number = 0; k < 8; k++) {
        const a: number = k * Math.PI / 4;
        g.drawLine(solid(rgb(255, 255, 255), 1), { x: 436 + 3 * Math.cos(a), y: 500 + 3 * Math.sin(a) }, { x: 436 + 7 * Math.cos(a), y: 500 + 7 * Math.sin(a) });
    }
    g.drawEllipse(rect(434, 498, 4, 4), fill(deep));
    text(g, 'Fountain', fonts.tiny, 421, 518, fill(deep));
};

const drawElectricalNetwork = (g: PdfGraphics): void => {
    const red: Rgb = rgb(213, 0, 0);
    const line: PdfPen = solid(red, 1.75);
    polyline(g, line, [[647, 540], [647, 410], [330, 410]]);           // main feeder
    polyline(g, line, [[440, 410], [440, 380]]);                         // main building
    polyline(g, line, [[330, 410], [215, 410], [215, 160], [180, 160]]); // cafeteria
    polyline(g, line, [[215, 425], [150, 425], [150, 440]]);             // parking
    polyline(g, line, [[647, 215], [610, 215], [610, 190]]);             // conference center
    // Transformer station
    g.drawRectangle(rect(630, 540, 36, 30), solid(red, 2), fill(rgb(255, 205, 210)));
    g.drawEllipse(rect(636, 550, 12, 12), solid(red, 1.25));
    g.drawEllipse(rect(646, 550, 12, 12), solid(red, 1.25));
    textC(g, 'TRANSFORMER', fonts.tiny, 614, 573, 68, fill(red));
    textC(g, 'STATION T1', fonts.tiny, 614, 580, 68, fill(red));
    // Electrical rooms
    [[433, 366, 'ER-1'], [165, 152, 'ER-2'], [143, 428, 'ER-3'], [603, 176, 'ER-4']].forEach((e: (number | string)[]): void => {
        const x: number = e[0] as number;
        const y: number = e[1] as number;
        g.drawRectangle(rect(x, y, 14, 12), solid(red, 1), fill(rgb(255, 235, 238)));
        polyline(g, solid(red, 1), [[x + 7, y + 1], [x + 4, y + 6], [x + 10, y + 6], [x + 7, y + 11]]);
        text(g, e[2] as string, fonts.tiny, x - 1, y + 13, fill(red));
    });
    // Distribution poles
    [[647, 410], [330, 410], [215, 410], [215, 160], [647, 215]].forEach((p: number[]): void => {
        g.drawRectangle(rect(p[0] - 2.5, p[1] - 2.5, 5, 5), solid(red, 1), fill(rgb(255, 255, 255)));
    });
    text(g, 'Electrical 11 kV feeder', fonts.tiny, 540, 400, fill(red));
};

const drawWaterSupply = (g: PdfGraphics): void => {
    const blue: Rgb = rgb(0, 91, 187);
    const branch: PdfPen = solid(blue, 1.75);
    polyline(g, solid(blue, 3), [[80, 425], [640, 425]]);
    polyline(g, branch, [[300, 425], [300, 380]]);     // main building
    polyline(g, branch, [[100, 425], [100, 190]]);     // cafeteria
    polyline(g, branch, [[100, 425], [100, 440]]);     // parking
    polyline(g, branch, [[520, 425], [520, 190]]);     // conference center
    // Reservoir
    g.drawEllipse(rect(38, 408, 42, 34), solid(blue, 2), fill(rgb(144, 202, 249)));
    g.drawArc(rect(46, 417, 26, 14), 10, 160, solid(rgb(255, 255, 255), 1));
    textC(g, 'RESERVOIR R1', fonts.tiny, 28, 444, 62, fill(blue));
    // Connection points
    [[300, 380], [100, 190], [100, 440], [520, 190], [200, 425], [400, 425], [520, 425], [640, 425]].forEach((p: number[]): void => {
        g.drawEllipse(rect(p[0] - 3.5, p[1] - 3.5, 7, 7), solid(blue, 1.25), fill(rgb(255, 255, 255)));
    });
    // Flow arrows
    [[150, 425, 170, 425], [450, 425, 470, 425], [300, 405, 300, 392]].forEach((a: number[]): void => {
        arrowHead(g, { x: a[0], y: a[1] }, { x: a[2], y: a[3] }, 6, fill(blue), solid(blue, 0.5));
    });
    text(g, 'Water main  DN300', fonts.tiny, 540, 430, fill(blue));
};

const drawFiberNetwork = (g: PdfGraphics): void => {
    const magenta: Rgb = rgb(197, 17, 98);
    const line: PdfPen = dashed(magenta, 2, [7, 3]);
    polyline(g, line, [[280, 396], [280, 485], [580, 485], [580, 190]]); // backbone to conference center
    polyline(g, line, [[280, 205], [110, 205], [110, 190]]);              // cafeteria
    polyline(g, line, [[280, 205], [280, 250]]);
    polyline(g, line, [[280, 485], [230, 485]]);                         // parking
    // Junction boxes
    [[280, 396], [280, 485], [580, 485], [580, 190], [280, 205], [110, 190], [230, 485]].forEach((p: number[]): void => {
        g.drawRectangle(rect(p[0] - 4, p[1] - 4, 8, 8), solid(magenta, 1.25), fill(rgb(248, 187, 208)));
    });
    // Data distribution nodes
    [[280, 250], [580, 330]].forEach((p: number[]): void => {
        g.drawEllipse(rect(p[0] - 6, p[1] - 6, 12, 12), solid(magenta, 1.5), fill(rgb(255, 255, 255)));
        g.drawEllipse(rect(p[0] - 2.5, p[1] - 2.5, 5, 5), fill(magenta));
    });
    text(g, 'DATA NODE DN-1', fonts.tiny, 190, 256, fill(magenta));
    text(g, 'DN-2', fonts.tiny, 588, 326, fill(magenta));
    text(g, 'Fiber backbone (144-core)', fonts.tiny, 590, 489, fill(magenta));
};

const drawCctv = (g: PdfGraphics): void => {
    const red: Rgb = rgb(183, 28, 28);
    // [x, y, direction in degrees (clockwise from east), range]
    const cameras: number[][] = [
        [250, 250, 225, 55], [450, 250, 315, 55], [450, 396, 45, 55], [250, 396, 135, 55],
        [230, 440, 0, 45], [180, 190, 100, 40], [480, 190, 135, 45],
        [338, 610, 270, 60], [668, 300, 180, 55], [312, 66, 90, 55], [70, 590, 315, 40]
    ];
    const spread: number = 70;
    // Monitoring zones
    g.drawRectangle(rect(236, 236, 228, 174), dashed(red, 1, [5, 3]));
    text(g, 'ZONE 1 - HQ', fonts.tiny, 238, 226, fill(red));
    g.drawRectangle(rect(62, 432, 176, 174), dashed(red, 1, [5, 3]));
    text(g, 'ZONE 2 - GARAGE', fonts.tiny, 64, 608, fill(red));
    g.drawRectangle(rect(472, 92, 156, 106), dashed(red, 1, [5, 3]));
    text(g, 'ZONE 3 - CONFERENCE', fonts.tiny, 474, 200, fill(red));
    // Coverage cones (semi-transparent pies)
    g.save();
    g.setTransparency(0.9, 0.3, 0);
    cameras.forEach((c: number[]): void => {
        g.drawPie(rect(c[0] - c[3], c[1] - c[3], 2 * c[3], 2 * c[3]), c[2] - spread / 2, spread, solid(red, 0.5), fill(rgb(255, 82, 82)));
    });
    g.restore();
    cameras.forEach((c: number[]): void => {
        const a: number = c[2] * Math.PI / 180;
        g.drawArc(rect(c[0] - c[3], c[1] - c[3], 2 * c[3], 2 * c[3]), c[2] - spread / 2, spread, dashed(red, 0.75, [2, 2]));
        g.drawLine(solid(red, 0.5), { x: c[0], y: c[1] }, { x: c[0] + c[3] * Math.cos(a), y: c[1] + c[3] * Math.sin(a) });
        // Camera icon
        g.drawEllipse(rect(c[0] - 4, c[1] - 4, 8, 8), solid(rgb(33, 33, 33), 1), fill(red));
        g.drawEllipse(rect(c[0] - 1.5, c[1] - 1.5, 3, 3), fill(rgb(255, 255, 255)));
    });
    text(g, 'CCTV coverage (11 cameras)', fonts.tiny, 40, 618, fill(red));
};

const drawAccessGates = (g: PdfGraphics): void => {
    const navy: Rgb = rgb(13, 71, 161);
    const gates: { x: number, y: number, vertical: boolean, name: string, lx: number, ly: number }[] = [
        { x: 300, y: 50, vertical: false, name: 'GATE A - North Service', lx: 322, ly: 56 },
        { x: 680, y: 300, vertical: true, name: 'GATE B - East Visitor', lx: 600, ly: 318 },
        { x: 350, y: 630, vertical: false, name: 'GATE C - Main Entrance', lx: 394, ly: 618 }
    ];
    gates.forEach((gt: { x: number, y: number, vertical: boolean, name: string, lx: number, ly: number }): void => {
        // Striped barrier arm
        for (let i: number = 0; i < 4; i++) {
            const stripe: Rect = gt.vertical ? rect(gt.x - 4, gt.y - 20 + i * 10, 8, 10) : rect(gt.x - 20 + i * 10, gt.y - 4, 10, 8);
            g.drawRectangle(stripe, solid(navy, 0.5), fill(i % 2 === 0 ? rgb(255, 255, 255) : rgb(211, 47, 47)));
        }
        // Guard house
        const house: Rect = gt.vertical ? rect(gt.x - 26, gt.y - 30, 16, 14) : rect(gt.x + 24, gt.y - 7, 16, 14);
        g.drawRectangle(house, solid(navy, 1.5), fill(rgb(144, 202, 249)));
        text(g, 'GH', fonts.tiny, house.x + 3, house.y + 4, fill(navy));
        text(g, gt.name, fonts.small, gt.lx, gt.ly, fill(navy));
    });
    // Visitor check points
    [[368, 598, 'CHECKPOINT 1'], [610, 270, 'CHECKPOINT 2']].forEach((c: (number | string)[]): void => {
        const x: number = c[0] as number;
        const y: number = c[1] as number;
        g.drawPolygon([{ x: x, y: y - 7 }, { x: x + 7, y: y }, { x: x, y: y + 7 }, { x: x - 7, y: y }], solid(navy, 1.5), fill(rgb(255, 235, 59)));
        g.drawLine(solid(navy, 1), { x: x - 3, y: y }, { x: x + 3, y: y });
        text(g, c[2] as string, fonts.tiny, x + 9, y - 3, fill(navy));
    });
    // Security barriers (bollards)
    for (let i: number = 0; i < 6; i++) {
        g.drawEllipse(rect(326 + i * 4, 588, 3.5, 3.5), solid(navy, 0.5), fill(rgb(38, 50, 56)));
    }
    text(g, 'Bollards', fonts.tiny, 300, 584, fill(navy));
};

const drawEmergencyExits = (g: PdfGraphics): void => {
    const green: Rgb = rgb(0, 200, 83);
    const dark: Rgb = rgb(0, 77, 64);
    const route: PdfPen = new PdfPen(green, 3, { dashStyle: PdfDashStyle.custom, dashPattern: [8, 4], lineCap: PdfLineCap.round });
    const routes: number[][][] = [
        [[250, 315], [215, 330], [182, 335]],
        [[450, 330], [480, 345], [500, 358]],
        [[410, 250], [410, 225], [392, 210]],
        [[550, 190], [550, 210], [540, 225]],
        [[150, 440], [150, 400], [175, 347]]
    ];
    routes.forEach((r: number[][]): void => {
        polyline(g, route, r);
        arrowHead(g, pt(r[r.length - 2]), pt(r[r.length - 1]), 9, fill(green), solid(dark, 0.75));
    });
    // Exit icons on building doors
    [[250, 315], [450, 330], [410, 250], [550, 190], [150, 440]].forEach((p: number[]): void => {
        g.drawRectangle(rect(p[0] - 11, p[1] - 6, 22, 12), solid(dark, 1), fill(green));
        textC(g, 'EXIT', fonts.tiny, p[0] - 11, p[1] - 3, 22, fill(rgb(255, 255, 255)));
    });
    // Assembly points
    [[170, 335, 'A1'], [510, 365, 'A2'], [385, 200, 'A3']].forEach((a: (number | string)[]): void => {
        const x: number = a[0] as number;
        const y: number = a[1] as number;
        g.drawEllipse(rect(x - 10, y - 10, 20, 20), solid(dark, 1.5), fill(rgb(255, 214, 0)));
        textC(g, a[2] as string, fonts.label, x - 10, y - 4, 20, fill(dark));
    });
    text(g, 'ASSEMBLY POINT A1', fonts.tiny, 125, 348, fill(dark));
    text(g, 'EMERGENCY EVACUATION ROUTES', fonts.tiny, 500, 380, fill(dark));
};

const drawVehicleRoutes = (g: PdfGraphics): void => {
    const asphalt: Rgb = rgb(55, 61, 66);
    ROADS.forEach((r: number[][]): void => {
        polyline(g, new PdfPen(asphalt, 9, { lineCap: PdfLineCap.round, lineJoin: PdfLineJoin.round }), r);
    });
    ROADS.forEach((r: number[][]): void => {
        polyline(g, dashed(rgb(255, 255, 255), 0.75, [5, 4]), r);
    });
    text(g, 'Main access road', fonts.tiny, 356, 560, fill(asphalt));
    text(g, 'Parking access', fonts.tiny, 262, 509, fill(asphalt));
    text(g, 'Service road', fonts.tiny, 190, 210, fill(asphalt));
    text(g, 'Circulation road', fonts.tiny, 430, 454, fill(asphalt));
    text(g, 'VEHICLE ROUTES', fonts.label, 30, 66, fill(asphalt));
};

const drawBicycleRoutes = (g: PdfGraphics): void => {
    const green: Rgb = rgb(0, 150, 60);
    const pen: PdfPen = dashed(green, 2.5, [8, 4], PdfLineCap.round);
    polyline(g, pen, [[335, 625], [335, 462], [572, 462], [572, 310], [676, 310]]);
    polyline(g, pen, [[335, 462], [240, 462], [240, 440]]);
    polyline(g, pen, [[572, 310], [572, 190]]);
    polyline(g, pen, [[315, 55], [315, 235], [135, 235], [135, 190]]);
    [[335, 560], [572, 380], [315, 140], [240, 452]].forEach((p: number[]): void => {
        g.drawEllipse(rect(p[0] - 5, p[1] - 5, 10, 10), solid(green, 1.5), fill(rgb(255, 255, 255)));
        g.drawEllipse(rect(p[0] - 1.5, p[1] - 1.5, 3, 3), fill(green));
    });
    text(g, 'Bicycle path', fonts.tiny, 268, 568, fill(green));
    text(g, 'BICYCLE ROUTES', fonts.label, 30, 66, fill(green));
};

const drawPedestrianRoutes = (g: PdfGraphics): void => {
    const orange: Rgb = rgb(245, 124, 0);
    const pen: PdfPen = dashed(orange, 2.5, [0.1, 5], PdfLineCap.round);
    polyline(g, pen, [[368, 625], [368, 402]]);
    polyline(g, pen, [[368, 440], [550, 440], [550, 300], [672, 290]]);
    polyline(g, pen, [[550, 300], [550, 190]]);
    polyline(g, pen, [[285, 55], [285, 228], [150, 228], [150, 190]]);
    polyline(g, pen, [[368, 495], [240, 495], [240, 440]]);
    g.drawRectangle(rect(240, 240, 220, 156), pen);
    text(g, 'Sidewalk', fonts.tiny, 372, 590, fill(orange));
    text(g, 'Pedestrian crossing', fonts.tiny, 290, 484, fill(orange));
    text(g, 'PEDESTRIAN ROUTES', fonts.label, 30, 66, fill(orange));
};

const drawSurveyGrid = (g: PdfGraphics, pageWidth: number, pageHeight: number): void => {
    const minor: PdfPen = solid(rgb(176, 190, 197), 0.25);
    const major: PdfPen = solid(rgb(96, 125, 139), 0.6);
    const step: number = 25;
    const tickPen: PdfPen = solid(rgb(55, 71, 79), 0.75);
    const label: PdfBrush = fill(rgb(55, 71, 79));
    for (let x: number = 0; x <= pageWidth; x += step) {
        const isMajor: boolean = x % 100 === 0;
        g.drawLine(isMajor ? major : minor, { x: x, y: 0 }, { x: x, y: pageHeight });
        g.drawLine(tickPen, { x: x, y: 0 }, { x: x, y: isMajor ? 8 : 4 });
        if (x % 50 === 0) {
            text(g, 'E' + x, fonts.tiny, x + 1.5, 9, label);
        }
    }
    for (let y: number = 0; y <= pageHeight; y += step) {
        const isMajor: boolean = y % 100 === 0;
        g.drawLine(isMajor ? major : minor, { x: 0, y: y }, { x: pageWidth, y: y });
        g.drawLine(tickPen, { x: 0, y: y }, { x: isMajor ? 8 : 4, y: y });
        if (y % 50 === 0) {
            text(g, 'N' + y, fonts.tiny, 9, y + 1, label);
        }
    }
    // Reference crosses at every major intersection
    for (let x: number = 100; x < pageWidth; x += 100) {
        for (let y: number = 100; y < pageHeight; y += 100) {
            g.drawLine(solid(rgb(96, 125, 139), 0.75), { x: x - 3, y: y }, { x: x + 3, y: y });
            g.drawLine(solid(rgb(96, 125, 139), 0.75), { x: x, y: y - 3 }, { x: x, y: y + 3 });
        }
    }
};

const drawLegend = (g: PdfGraphics): void => {
    const x0: number = 695;
    const y0: number = 56;
    g.drawRectangle(rect(x0, y0, 185, 404), solid(rgb(40, 50, 60), 1.25), fill(rgb(255, 255, 255)));
    g.drawRectangle(rect(x0, y0, 185, 22), solid(rgb(40, 50, 60), 1.25), fill(rgb(40, 50, 60)));
    textC(g, 'LEGEND', fonts.heading, x0, y0 + 6, 185, fill(rgb(255, 255, 255)));

    const rows: string[] = ['Building', 'Parking', 'Trees', 'Gardens', 'Water', 'Electrical', 'Water Supply', 'Fiber Network', 'Security', 'Transportation'];
    const descriptions: string[] = ['Office, conference, cafeteria', 'Multi-level garage', 'Tree canopy', 'Beds and lawns', 'Pond, fountain, channels',
        '11 kV network', 'Main and branches', 'Backbone and nodes', 'CCTV, gates, exits', 'Vehicle / bicycle / pedestrian'];
    const sx: number = x0 + 10;
    rows.forEach((name: string, i: number): void => {
        const y: number = y0 + 34 + i * 36;
        const cy: number = y + 8;
        switch (name) {
            case 'Building':
                g.drawRectangle(rect(sx, y, 30, 16), solid(rgb(38, 50, 56), 1.5), fill(rgb(176, 190, 197)));
                g.drawRectangle(rect(sx + 5, y + 4, 8, 8), fill(rgb(207, 216, 220)));
                g.drawRectangle(rect(sx + 17, y + 4, 8, 8), fill(rgb(207, 216, 220)));
                break;
            case 'Parking':
                g.drawRectangle(rect(sx, y, 30, 16), solid(rgb(66, 66, 66), 1.5), fill(rgb(189, 189, 189)));
                g.drawRectangle(rect(sx + 5, y + 3, 7, 10), fill(rgb(21, 101, 192)));
                g.drawRectangle(rect(sx + 17, y + 3, 7, 10), fill(rgb(198, 40, 40)));
                break;
            case 'Trees':
                g.drawEllipse(rect(sx + 3, y, 16, 16), solid(rgb(27, 94, 32), 0.75), fill(rgb(46, 125, 50)));
                g.drawEllipse(rect(sx + 9, y + 4, 7, 6), fill(rgb(129, 199, 132)));
                g.drawEllipse(rect(sx + 18, y + 5, 11, 11), solid(rgb(27, 94, 32), 0.75), fill(rgb(56, 142, 60)));
                break;
            case 'Gardens':
                g.drawRectangle(rect(sx, y, 30, 16), solid(rgb(85, 139, 47), 1.25), fill(rgb(174, 213, 129)));
                g.drawEllipse(rect(sx + 8, y + 4, 14, 8), solid(rgb(194, 24, 91), 0.75), fill(rgb(244, 143, 177)));
                break;
            case 'Water':
                g.drawEllipse(rect(sx, y, 30, 16), solid(rgb(21, 101, 192), 1.5), fill(rgb(100, 181, 246)));
                g.drawArc(rect(sx + 7, y + 4, 16, 8), 200, 120, solid(rgb(255, 255, 255), 0.75));
                break;
            case 'Electrical':
                g.drawLine(solid(rgb(213, 0, 0), 1.75), { x: sx, y: cy }, { x: sx + 30, y: cy });
                g.drawRectangle(rect(sx + 11, cy - 4, 8, 8), solid(rgb(213, 0, 0), 1), fill(rgb(255, 205, 210)));
                break;
            case 'Water Supply':
                g.drawLine(solid(rgb(0, 91, 187), 3), { x: sx, y: cy }, { x: sx + 30, y: cy });
                g.drawEllipse(rect(sx + 11.5, cy - 3.5, 7, 7), solid(rgb(0, 91, 187), 1.25), fill(rgb(255, 255, 255)));
                break;
            case 'Fiber Network':
                g.drawLine(dashed(rgb(197, 17, 98), 2, [7, 3]), { x: sx, y: cy }, { x: sx + 30, y: cy });
                g.drawRectangle(rect(sx + 11, cy - 4, 8, 8), solid(rgb(197, 17, 98), 1.25), fill(rgb(248, 187, 208)));
                break;
            case 'Security':
                g.drawPie(rect(sx, cy - 14, 30, 30), 20, 140, solid(rgb(183, 28, 28), 0.5), fill(rgb(255, 138, 128)));
                g.drawEllipse(rect(sx + 11, cy - 3.5, 7, 7), solid(rgb(33, 33, 33), 1), fill(rgb(183, 28, 28)));
                break;
            default:
                g.drawLine(solid(rgb(55, 61, 66), 4), { x: sx, y: y + 2 }, { x: sx + 30, y: y + 2 });
                g.drawLine(dashed(rgb(0, 150, 60), 2, [6, 3]), { x: sx, y: y + 8 }, { x: sx + 30, y: y + 8 });
                g.drawLine(dashed(rgb(245, 124, 0), 2, [0.1, 4], PdfLineCap.round), { x: sx, y: y + 14 }, { x: sx + 30, y: y + 14 });
                break;
        }
        text(g, name, fonts.label, sx + 40, y);
        text(g, descriptions[i], fonts.tiny, sx + 40, y + 11, grey);
    });
};

// ---------- Document assembly ----------
const addBtn: Button = new Button({ cssClass: 'e-primary' });
addBtn.appendTo('#addBtn');
addBtn.element.onclick = (): void => {
    const document: PdfDocument = new PdfDocument();
    const settings: PdfPageSettings = new PdfPageSettings();
    settings.size = { width: 900, height: 650 };
    settings.margins = new PdfMargins(0);
    const page: PdfPage = document.addPage(settings);

    // Layer structure: a root group holds the complete hierarchy as nested groups and layers.
    const layers: PdfLayerCollection = document.layers;
    const root: PdfLayerGroup = layers.addGroup('Office Campus Master Plan');

    const boundary: PdfLayer = root.add('Property Boundary', true);
    boundary.locked = true;

    const architecture: PdfLayerGroup = root.addGroup('Architecture');
    const mainBuilding: PdfLayer = architecture.add('Main Building', true);
    const conference: PdfLayer = architecture.add('Conference Center', true);
    const cafeteria: PdfLayer = architecture.add('Cafeteria', true);
    const garage: PdfLayer = architecture.add('Parking Garage', true);

    const landscaping: PdfLayerGroup = root.addGroup('Landscaping');
    const gardens: PdfLayer = landscaping.add('Gardens', true);
    const trees: PdfLayer = landscaping.add('Trees', true);
    const water: PdfLayer = landscaping.add('Water Features', true);

    const utilities: PdfLayerGroup = root.addGroup('Utilities');
    const electrical: PdfLayer = utilities.add('Electrical Network', true);
    const waterSupply: PdfLayer = utilities.add('Water Supply', true);
    const fiber: PdfLayer = utilities.add('Fiber Network', true);

    const security: PdfLayerGroup = root.addGroup('Security');
    const cctv: PdfLayer = security.add('CCTV Coverage', true);
    const gates: PdfLayer = security.add('Access Gates', true);
    const exits: PdfLayer = security.add('Emergency Exits', true);

    // Only one transportation layer is visible at a time (radio group).
    const transportation: PdfLayerGroup = root.addGroup('Transportation Routes');
    const vehicle: PdfLayer = transportation.add('Vehicle Routes', true);
    const bicycle: PdfLayer = transportation.add('Bicycle Routes', false);
    const pedestrian: PdfLayer = transportation.add('Pedestrian Routes', false);
    const radio: PdfLayerRadioGroup = new PdfLayerRadioGroup();
    radio.add(vehicle);
    radio.add(bicycle);
    radio.add(pedestrian);
    document.layerRadioGroups.add(radio);

    const surveyGrid: PdfLayer = root.add('Survey Grid', false);
    const legend: PdfLayer = root.add('Legend', true);

    // Graphics are created in drawing (z-) order: ground, landscape, utilities, routes, structures, annotations.
    drawPropertyBoundary(boundary.createGraphics(page));
    drawGardens(gardens.createGraphics(page));
    drawWaterFeatures(water.createGraphics(page));
    drawWaterSupply(waterSupply.createGraphics(page));
    drawElectricalNetwork(electrical.createGraphics(page));
    drawFiberNetwork(fiber.createGraphics(page));
    drawVehicleRoutes(vehicle.createGraphics(page));
    drawBicycleRoutes(bicycle.createGraphics(page));
    drawPedestrianRoutes(pedestrian.createGraphics(page));
    drawTrees(trees.createGraphics(page));
    drawMainBuilding(mainBuilding.createGraphics(page));
    drawConferenceCenter(conference.createGraphics(page));
    drawCafeteria(cafeteria.createGraphics(page));
    drawParkingGarage(garage.createGraphics(page));
    drawCctv(cctv.createGraphics(page));
    drawAccessGates(gates.createGraphics(page));
    drawEmergencyExits(exits.createGraphics(page));
    drawSurveyGrid(surveyGrid.createGraphics(page), 900, 650);
    drawLegend(legend.createGraphics(page));

    document.save('Layers.pdf');
    document.destroy();
};
