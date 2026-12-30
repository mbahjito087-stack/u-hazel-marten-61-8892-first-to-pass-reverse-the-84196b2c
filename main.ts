// Balik urutan baris sebuah file, byte demi byte.
//
// Baris hanya dipisah oleh LF (0x0A). Semua byte lain — CR, spasi dan tab
// di ujung baris, NUL, karakter kontrol, BOM, pemisah Unicode U+2028/2029 —
// adalah isi baris dan dipertahankan persis. Karena itu program ini tidak
// pernah men-decode teks: seluruh pekerjaan dilakukan pada Buffer mentah,
// jadi tidak ada byte yang bisa berubah karena round-trip encoding.
//
// Aturan baris terakhir: LF di akhir file mengakhiri baris terakhir dan
// tidak menciptakan baris kosong ekstra. File kosong menghasilkan keluaran
// kosong; file berisi satu LF adalah satu baris kosong.
//
// Pemakaian:
//   node main.ts            mode grader: /input/<id>.in -> /output/<id>.out
//   node main.ts input.txt  mode manual: hasil ditulis ke stdout

const fs = require("node:fs");
const path = require("node:path");

const LF = 0x0a;

// Potong data menjadi baris-baris (tanpa LF penutupnya). Potongan adalah
// subarray dari buffer asal, jadi tidak ada penyalinan dan tidak ada byte
// yang diubah.
function splitLines(data) {
  const lines = [];
  let start = 0;
  for (;;) {
    const idx = data.indexOf(LF, start);
    if (idx === -1) break;
    lines.push(data.subarray(start, idx));
    start = idx + 1;
  }
  // Sisa byte sesudah LF terakhir adalah baris terakhir tanpa penutup.
  // Kalau file berakhir tepat di LF (atau kosong), tidak ada sisa.
  if (start < data.length) {
    lines.push(data.subarray(start));
  }
  return lines;
}

// Susun keluaran: baris-baris dalam urutan terbalik, masing-masing
// diakhiri tepat satu LF. Buffer keluaran dialokasikan sekali sebesar
// ukuran persisnya (total byte isi + satu LF per baris), lalu tiap baris
// disalin langsung ke posisinya — tidak ada penggabungan berulang, jadi
// 1 juta baris tetap selesai jauh di bawah batas waktu grader.
function reverseLines(data) {
  const lines = splitLines(data);
  if (lines.length === 0) return Buffer.alloc(0);
  let size = lines.length; // satu LF penutup per baris
  for (let i = 0; i < lines.length; i++) size += lines[i].length;
  const out = Buffer.allocUnsafe(size);
  let w = 0;
  for (let i = lines.length - 1; i >= 0; i--) {
    w += lines[i].copy(out, w);
    out[w++] = LF;
  }
  return out;
}

function main() {
  const arg = process.argv[2];
  if (arg) {
    // Mode manual: baca file dari argumen, tulis hasil ke stdout.
    const data = fs.readFileSync(arg);
    process.stdout.write(reverseLines(data));
    return;
  }

  // Mode grader: satu-satunya file di /input adalah <id>.in, jawabannya
  // ditulis ke /output/<id>.out. Tulis sinkron sekali jalan supaya
  // selesai sebelum proses berakhir.
  const entries = fs.readdirSync("/input");
  const inputName = entries.find((name) => name.endsWith(".in")) || entries[0];
  const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;
  const data = fs.readFileSync(path.join("/input", inputName));
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync(path.join("/output", id + ".out"), reverseLines(data));
}

main();
