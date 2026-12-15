import type { Course, ScheduleTeacherSummary } from "@/types/lms";

const PATTERN_COUNT = 3;
const SLOTS_PER_DAY = 3;
const WEEKDAYS = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;
const XLSX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

type TemplateCourse = Pick<
  Course,
  "id" | "name" | "academic_year" | "class_group" | "subject"
>;
type TemplateTeacher = Pick<ScheduleTeacherSummary, "id" | "full_name">;

type XmlCell = string;

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function inlineCell(reference: string, value: string, style = 0): XmlCell {
  return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function blankCell(reference: string, style = 0): XmlCell {
  return `<c r="${reference}" s="${style}"/>`;
}

function formulaCell(reference: string, formula: string, style = 0): XmlCell {
  return `<c r="${reference}" s="${style}"><f>${escapeXml(formula)}</f><v></v></c>`;
}

function numberCell(reference: string, value: number, style = 0): XmlCell {
  return `<c r="${reference}" s="${style}"><v>${value}</v></c>`;
}

function dateSerial(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  return Math.floor(timestamp / 86_400_000) + 25_569;
}

function courseLabel(course: TemplateCourse) {
  return `${course.subject.name} (${course.subject.code}) · ${course.class_group.name} · ${course.academic_year.name}`;
}

function uniqueCourseLabels(courses: readonly TemplateCourse[]) {
  const labels = courses.map(courseLabel);
  const totals = new Map<string, number>();
  for (const label of labels) totals.set(label, (totals.get(label) ?? 0) + 1);
  const collisionLabels = labels.map((label, index) =>
    (totals.get(label) ?? 0) > 1 ? `${label} · ${courses[index].name}` : label,
  );
  const collisionTotals = new Map<string, number>();
  for (const label of collisionLabels) {
    collisionTotals.set(label, (collisionTotals.get(label) ?? 0) + 1);
  }
  return collisionLabels.map((label, index) =>
    (collisionTotals.get(label) ?? 0) > 1
      ? `${label} · ${courses[index].id.slice(-6)}`
      : label,
  );
}

function workbookStyles() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="hh:mm"/></numFmts>
  <fonts count="4">
    <font><sz val="11"/><color rgb="FF1B2D26"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="11"/><color rgb="FF1A6F49"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="10"/><color rgb="FF1B2D26"/><name val="Calibri"/><family val="2"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1A6F49"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE7F4ED"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F7F3"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFD1DED6"/></left><right style="thin"><color rgb="FFD1DED6"/></right><top style="thin"><color rgb="FFD1DED6"/></top><bottom style="thin"><color rgb="FFD1DED6"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="11">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1" applyProtection="1"><alignment vertical="center" wrapText="1"/><protection locked="0"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1" applyProtection="1"><alignment horizontal="center" vertical="center"/><protection locked="0"/></xf>
    <xf numFmtId="165" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1" applyProtection="1"><alignment horizontal="center" vertical="center"/><protection locked="0"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function worksheetXml(input: {
  rows: string[];
  merges: string[];
  validations: string[];
  dimension: string;
  columns: string;
  tabColor?: string;
  selected?: boolean;
  protectInputs?: boolean;
}) {
  const mergeXml = input.merges.length
    ? `<mergeCells count="${input.merges.length}">${input.merges.map((range) => `<mergeCell ref="${range}"/>`).join("")}</mergeCells>`
    : "";
  const validationXml = input.validations.length
    ? `<dataValidations count="${input.validations.length}">${input.validations.join("")}</dataValidations>`
    : "";
  const tabXml = input.tabColor
    ? `<sheetPr><tabColor rgb="${input.tabColor}"/></sheetPr>`
    : "";
  const protectionXml = input.protectInputs
    ? `<sheetProtection sheet="1" objects="1" scenarios="1" formatCells="1" formatColumns="1" formatRows="1" insertColumns="1" insertRows="1" deleteColumns="1" deleteRows="1" selectLockedCells="0" selectUnlockedCells="1"/>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${tabXml}<dimension ref="${input.dimension}"/><sheetViews><sheetView${input.selected ? ` tabSelected="1"` : ""} workbookViewId="0" showGridLines="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="22"/><cols>${input.columns}</cols><sheetData>${input.rows.join("")}</sheetData>
  ${protectionXml}${mergeXml}${validationXml}<pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>
</worksheet>`;
}

function buildMainWorksheet() {
  const rows: string[] = [];
  const merges: string[] = [];
  const validations: string[] = [];
  let rowNumber = 0;
  let maxRow = 0;
  const addRow = (cells: XmlCell[], height?: number) => {
    rowNumber += 1;
    maxRow = rowNumber;
    rows.push(`<row r="${rowNumber}"${height ? ` ht="${height}" customHeight="1"` : ""}>${cells.join("")}</row>`);
    return rowNumber;
  };
  const mergedHeading = (text: string, style: number, height = 24) => {
    const row = addRow([inlineCell(`A${rowNumber + 1}`, text, style)], height);
    merges.push(`A${row}:D${row}`);
    return row;
  };
  const addListValidation = (reference: string, formula: string, prompt: string, title: string) => {
    validations.push(`<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorStyle="stop" promptTitle="${escapeXml(title)}" prompt="${escapeXml(prompt)}" errorTitle="Pilihan tidak valid" error="Pilih nilai dari daftar yang tersedia." sqref="${reference}"><formula1>${escapeXml(formula)}</formula1></dataValidation>`);
  };
  const addCustomValidation = (reference: string, formula: string, prompt: string, title: string) => {
    validations.push(`<dataValidation type="custom" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorStyle="stop" promptTitle="${escapeXml(title)}" prompt="${escapeXml(prompt)}" errorTitle="Periksa nilai" error="${escapeXml(prompt)}" sqref="${reference}"><formula1>${escapeXml(formula)}</formula1></dataValidation>`);
  };

  const titleRow = addRow([inlineCell("A1", "Template Pola Jadwal Mengajar", 1)], 34);
  merges.push(`A${titleRow}:D${titleRow}`);
  const guideRow = addRow([inlineCell("A2", "Isi satu course dan guru pengampu per blok. Pilih hanya opsi terdaftar; kelas, tahun, dan batas tanggal mengikuti course. Tanggal memakai YYYY-MM-DD (contoh 2026-12-15), akhir boleh kosong. LMS memakai jam bebas, belum memiliki daftar sesi mapel; isi jam mulai–selesai berpasangan dalam format 24 jam WIB (contoh 07:00–08:30) dan kosongkan slot yang tidak dipakai. File ini untuk perencanaan, belum dapat diimpor otomatis; simpan pola melalui formulir Jadwal Mengajar.", 2)], 62);
  merges.push(`A${guideRow}:D${guideRow + 1}`);
  addRow([], 12);

  for (let patternIndex = 0; patternIndex < PATTERN_COUNT; patternIndex += 1) {
    const patternNumber = String(patternIndex + 1).padStart(2, "0");
    const courseRow = rowNumber + 3;
    const headingRow = addRow([
      formulaCell(`A${rowNumber + 1}`, `CONCATENATE("Pola ${patternNumber}",IF(B${courseRow}<>""," · "&B${courseRow},""))`, 1),
    ], 30);
    merges.push(`A${headingRow}:D${headingRow}`);
    mergedHeading("A. Identitas & masa berlaku", 3, 25);

    const courseInputRow = addRow([
      inlineCell(`A${rowNumber + 1}`, "Course / mata pelajaran", 5),
      blankCell(`B${rowNumber + 1}`, 6),
      inlineCell(`C${rowNumber + 1}`, "Kelas (otomatis)", 5),
      formulaCell(`D${rowNumber + 1}`, `IFERROR(VLOOKUP(B${rowNumber + 1},CourseInfo,3,FALSE),"")`, 7),
    ]);
    const teacherInputRow = addRow([
      inlineCell(`A${rowNumber + 1}`, "Guru pengampu", 5),
      blankCell(`B${rowNumber + 1}`, 6),
      inlineCell(`C${rowNumber + 1}`, "Tahun ajaran (otomatis)", 5),
      formulaCell(`D${rowNumber + 1}`, `IFERROR(VLOOKUP(B${courseInputRow},CourseInfo,4,FALSE),"")`, 7),
    ]);
    const dateInputRow = addRow([
      inlineCell(`A${rowNumber + 1}`, "Mulai berlaku", 5),
      blankCell(`B${rowNumber + 1}`, 8),
      inlineCell(`C${rowNumber + 1}`, "Akhir berlaku (opsional)", 5),
      blankCell(`D${rowNumber + 1}`, 8),
    ]);
    addRow([inlineCell(`A${rowNumber + 1}`, "Tanggal efektif harus berada di masa aktif tahun ajaran course yang dipilih.", 2)], 27);
    merges.push(`A${rowNumber}:D${rowNumber}`);

    addListValidation(`B${courseInputRow}`, "CourseOptions", "Daftar menampilkan course aktif beserta mapel, kelas, dan tahun ajaran.", "Course aktif");
    addListValidation(`B${teacherInputRow}`, `INDIRECT(IFERROR(VLOOKUP($B$${courseInputRow},CourseTeacherMap,2,FALSE),"EmptyTeachers"))`, "Guru aktif yang sudah ditugaskan pada course terpilih.", "Guru pengampu");
    addCustomValidation(`B${dateInputRow}`, `AND(ISNUMBER(B${dateInputRow}),B${dateInputRow}>=VLOOKUP($B$${courseInputRow},CourseInfo,5,FALSE),B${dateInputRow}<=VLOOKUP($B$${courseInputRow},CourseInfo,6,FALSE))`, "Tanggal mulai harus berada dalam tahun ajaran aktif course.", "Mulai berlaku");
    addCustomValidation(`D${dateInputRow}`, `OR(D${dateInputRow}="",AND(ISNUMBER(D${dateInputRow}),D${dateInputRow}>=B${dateInputRow},D${dateInputRow}<=VLOOKUP($B$${courseInputRow},CourseInfo,6,FALSE)))`, "Tanggal akhir boleh kosong; jika diisi, tanggal harus setelah mulai dan sebelum akhir tahun ajaran.", "Akhir berlaku");

    mergedHeading("B. Jadwal Senin–Jumat", 3, 25);
    for (let dayIndex = 0; dayIndex < 5; dayIndex += 1) {
      addDaySection(WEEKDAYS[dayIndex], false);
    }
    mergedHeading("Akhir pekan (opsional · didukung LMS)", 3, 25);
    for (let dayIndex = 5; dayIndex < WEEKDAYS.length; dayIndex += 1) {
      addDaySection(WEEKDAYS[dayIndex], true);
    }
    if (patternIndex < PATTERN_COUNT - 1) addRow([], 18);
  }

  function addDaySection(day: (typeof WEEKDAYS)[number], optional: boolean) {
    const label = optional ? `${day.toLocaleUpperCase("id-ID")} · OPSIONAL` : day.toLocaleUpperCase("id-ID");
    const heading = addRow([inlineCell(`A${rowNumber + 1}`, label, 3)], 23);
    merges.push(`A${heading}:D${heading}`);
    addRow([
      inlineCell(`A${rowNumber + 1}`, "Slot", 4),
      inlineCell(`B${rowNumber + 1}`, "Jam mulai", 4),
      inlineCell(`C${rowNumber + 1}`, "Jam selesai", 4),
    ], 22);
    for (let slot = 0; slot < SLOTS_PER_DAY; slot += 1) {
      const slotRow = addRow([
        numberCell(`A${rowNumber + 1}`, slot + 1, 10),
        blankCell(`B${rowNumber + 1}`, 9),
        blankCell(`C${rowNumber + 1}`, 9),
      ], 23);
      addCustomValidation(`B${slotRow}`, `OR(B${slotRow}="",AND(ISNUMBER(B${slotRow}),B${slotRow}>=0,B${slotRow}<1,OR(C${slotRow}="",C${slotRow}>B${slotRow})))`, "Masukkan jam 24 jam WIB. Jam selesai harus lebih akhir dari jam mulai.", "Jam mulai");
      addCustomValidation(`C${slotRow}`, `OR(C${slotRow}="",AND(ISNUMBER(B${slotRow}),ISNUMBER(C${slotRow}),C${slotRow}>B${slotRow},C${slotRow}<1))`, "Jam selesai harus setelah jam mulai pada hari yang sama.", "Jam selesai");
    }
  }

  const columns = `<col min="1" max="1" width="26" customWidth="1"/><col min="2" max="2" width="42" customWidth="1"/><col min="3" max="3" width="27" customWidth="1"/><col min="4" max="4" width="34" customWidth="1"/>`;
  return worksheetXml({
    rows,
    merges,
    validations,
    dimension: `A1:D${maxRow}`,
    columns,
    tabColor: "FF1A6F49",
    selected: true,
    protectInputs: true,
  });
}

function buildReferenceWorksheet(
  courses: readonly TemplateCourse[],
  labels: readonly string[],
  teachersByCourse: ReadonlyMap<string, readonly TemplateTeacher[]>,
) {
  const rows = new Map<number, string[]>();
  const ensureRow = (rowNumber: number) => {
    const row = rows.get(rowNumber) ?? [];
    rows.set(rowNumber, row);
    return row;
  };
  const addCell = (rowNumber: number, cell: XmlCell) => ensureRow(rowNumber).push(cell);
  const firstCourseRow = 2;
  const lastCourseRow = courses.length + 1;

  const headers = [
    ["A1", "Course"],
    ["B1", "Daftar guru"],
    ["C1", "Kelas"],
    ["D1", "Tahun ajaran"],
    ["E1", "Mulai tahun"],
    ["F1", "Akhir tahun"],
    ["I1", "Guru aktif per course"],
  ] as const;
  for (const [reference, label] of headers) addCell(1, inlineCell(reference, label));
  addCell(2, blankCell("I2"));

  let teacherRow = lastCourseRow + 3;
  const teacherDefinedNames: string[] = [];
  for (let index = 0; index < courses.length; index += 1) {
    const course = courses[index];
    const rowNumber = firstCourseRow + index;
    const rangeName = `CourseTeachers_${index + 1}`;
    addCell(rowNumber, inlineCell(`A${rowNumber}`, labels[index]));
    addCell(rowNumber, inlineCell(`B${rowNumber}`, rangeName));
    addCell(rowNumber, inlineCell(`C${rowNumber}`, course.class_group.name));
    addCell(rowNumber, inlineCell(`D${rowNumber}`, course.academic_year.name));
    addCell(rowNumber, numberCell(`E${rowNumber}`, dateSerial(course.academic_year.starts_on)));
    addCell(rowNumber, numberCell(`F${rowNumber}`, dateSerial(course.academic_year.ends_on)));

    const teachers = teachersByCourse.get(course.id) ?? [];
    if (teachers.length === 0) {
      teacherDefinedNames.push(
        `<definedName name="${rangeName}">'Referensi'!$I$2</definedName>`,
      );
      continue;
    }
    const start = teacherRow;
    for (const teacher of teachers) {
      addCell(teacherRow, inlineCell(`I${teacherRow}`, teacher.full_name));
      teacherRow += 1;
    }
    const end = teacherRow - 1;
    teacherDefinedNames.push(
      `<definedName name="${rangeName}">'Referensi'!$I$${start}:$I$${end}</definedName>`,
    );
  }

  const sheetRows = Array.from(rows.entries())
    .sort(([left], [right]) => left - right)
    .map(([rowNumber, cells]) => {
      const orderedCells = cells.sort((left, right) => {
        const leftColumn = left.match(/ r="([A-Z]+)\d+"/)?.[1] ?? "";
        const rightColumn = right.match(/ r="([A-Z]+)\d+"/)?.[1] ?? "";
        return leftColumn.localeCompare(rightColumn);
      });
      return `<row r="${rowNumber}">${orderedCells.join("")}</row>`;
    });
  const lastRefRow = Math.max(8, teacherRow - 1, lastCourseRow);
  const columns = `<col min="1" max="1" width="58" customWidth="1"/><col min="2" max="2" width="26" customWidth="1"/><col min="3" max="4" width="28" customWidth="1"/><col min="5" max="6" width="16" customWidth="1"/><col min="9" max="9" width="42" customWidth="1"/>`;
  const sheetXml = worksheetXml({
    rows: sheetRows,
    merges: [],
    validations: [],
    dimension: `A1:I${lastRefRow}`,
    columns,
  });

  const courseInfoEnd = Math.max(firstCourseRow, lastCourseRow);
  const definedNames = [
    `<definedName name="CourseOptions">'Referensi'!$A$${firstCourseRow}:$A$${courseInfoEnd}</definedName>`,
    `<definedName name="CourseInfo">'Referensi'!$A$${firstCourseRow}:$F$${courseInfoEnd}</definedName>`,
    `<definedName name="CourseTeacherMap">'Referensi'!$A$${firstCourseRow}:$B$${courseInfoEnd}</definedName>`,
    `<definedName name="EmptyTeachers">'Referensi'!$I$2</definedName>`,
    ...teacherDefinedNames,
  ].filter(Boolean);

  return { sheetXml, definedNames };
}

function mainWorkbookXml(definedNames: readonly string[]) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <fileVersion appName="xl" lastEdited="7" lowestEdited="7" rupBuild="28000"/>
  <workbookPr defaultThemeVersion="166925"/><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="18000" windowHeight="10000"/></bookViews>
  <sheets><sheet name="Jadwal Mingguan" sheetId="1" r:id="rId1"/><sheet name="Referensi" sheetId="2" state="hidden" r:id="rId2"/></sheets>
  <definedNames>${definedNames.join("")}</definedNames><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/>
</workbook>`;
}

function workbookFiles(referenceSheet: string, definedNames: readonly string[], mainSheet: string) {
  return [
    {
      name: "[Content_Types].xml",
      body: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
    },
    {
      name: "_rels/.rels",
      body: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: "xl/workbook.xml",
      body: mainWorkbookXml(definedNames),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      body: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: "xl/worksheets/sheet1.xml", body: mainSheet },
    { name: "xl/worksheets/sheet2.xml", body: referenceSheet },
    { name: "xl/styles.xml", body: workbookStyles() },
  ];
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoredZip(files: readonly { name: string; body: string }[]) {
  const encoder = new TextEncoder();
  const prepared = files.map((file) => ({
    name: encoder.encode(file.name),
    body: encoder.encode(file.body),
  }));
  const localSizes = prepared.map(({ name, body }) => 30 + name.length + body.length);
  const centralSizes = prepared.map(({ name }) => 46 + name.length);
  const centralSize = centralSizes.reduce((sum, size) => sum + size, 0);
  const totalSize =
    localSizes.reduce((sum, size) => sum + size, 0) + centralSize + 22;
  const output = new ArrayBuffer(totalSize);
  const bytes = new Uint8Array(output);
  const view = new DataView(output);
  const offsets: number[] = [];
  let offset = 0;

  prepared.forEach(({ name, body }, index) => {
    offsets.push(offset);
    const checksum = crc32(body);
    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 0x0800, true);
    view.setUint16(offset + 8, 0, true);
    view.setUint16(offset + 10, 0, true);
    view.setUint16(offset + 12, 0x0021, true);
    view.setUint32(offset + 14, checksum, true);
    view.setUint32(offset + 18, body.length, true);
    view.setUint32(offset + 22, body.length, true);
    view.setUint16(offset + 26, name.length, true);
    view.setUint16(offset + 28, 0, true);
    bytes.set(name, offset + 30);
    bytes.set(body, offset + 30 + name.length);
    offset += localSizes[index];
  });

  const centralOffset = offset;
  prepared.forEach(({ name, body }, index) => {
    const checksum = crc32(body);
    view.setUint32(offset, 0x02014b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 20, true);
    view.setUint16(offset + 8, 0x0800, true);
    view.setUint16(offset + 10, 0, true);
    view.setUint16(offset + 12, 0, true);
    view.setUint16(offset + 14, 0x0021, true);
    view.setUint32(offset + 16, checksum, true);
    view.setUint32(offset + 20, body.length, true);
    view.setUint32(offset + 24, body.length, true);
    view.setUint16(offset + 28, name.length, true);
    view.setUint16(offset + 30, 0, true);
    view.setUint16(offset + 32, 0, true);
    view.setUint16(offset + 34, 0, true);
    view.setUint16(offset + 36, 0, true);
    view.setUint32(offset + 38, 0, true);
    view.setUint32(offset + 42, offsets[index], true);
    bytes.set(name, offset + 46);
    offset += centralSizes[index];
  });

  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, prepared.length, true);
  view.setUint16(offset + 10, prepared.length, true);
  view.setUint32(offset + 12, centralSize, true);
  view.setUint32(offset + 16, centralOffset, true);
  view.setUint16(offset + 20, 0, true);
  return output;
}

export function createScheduleTemplateWorkbook(
  courses: readonly TemplateCourse[],
  teachersByCourse: ReadonlyMap<string, readonly TemplateTeacher[]>,
) {
  if (courses.length === 0) {
    throw new Error("Belum ada course aktif untuk dijadikan pilihan template.");
  }
  const labels = uniqueCourseLabels(courses);
  const { sheetXml: referenceSheet, definedNames } = buildReferenceWorksheet(
    courses,
    labels,
    teachersByCourse,
  );
  const mainSheet = buildMainWorksheet();
  const bytes = createStoredZip(workbookFiles(referenceSheet, definedNames, mainSheet));
  return new Blob([bytes], { type: XLSX_MIME_TYPE });
}
