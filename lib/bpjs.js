'use strict';
/*
 * Kalkulator iuran BPJS (Ketenagakerjaan + Kesehatan) untuk payroll & PPh 21.
 *
 * Semua tarif & batas upah DAPAT DIUBAH lewat Pengaturan BPJS. DEFAULT_CONFIG
 * di sini hanya nilai awal (prefill 2026) — angka berubah tiap ada aturan baru,
 * mis. batas upah JP naik ke Rp11.086.300 mulai Maret 2026 (dari Rp10.547.400).
 *
 * Perlakuan PPh 21 (acuan PP 58/2023 + praktik lapangan):
 *  - Premi yg DIBAYAR PERUSAHAAN utk JKK, JKM, Kesehatan  => MENAMBAH bruto (kena TER bulanan).
 *  - Iuran JHT & JP bagian perusahaan                     => ditangguhkan (tidak menambah bruto bulanan).
 *  - Iuran JHT (2%) & JP (1%) bagian KARYAWAN             => pengurang di hitungan tahunan (Desember).
 *  - Iuran Kesehatan bagian karyawan                      => potongan gaji, BUKAN pengurang pajak.
 */

const DEFAULT_CONFIG = {
  jkkClasses: { I: 0.24, II: 0.54, III: 0.89, IV: 1.27, V: 1.74 }, // % upah per tingkat risiko (I=sangat rendah .. V=sangat tinggi)
  jkm: 0.30,                                                       // % (ditanggung perusahaan)
  jhtPerush: 3.70, jhtKary: 2.00,                                  // % JHT (total 5,7%)
  jpPerush: 2.00, jpKary: 1.00, jpBatasUpah: 11086300,             // % JP (total 3%) + batas upah (Maret 2026+)
  kesPerush: 4.00, kesKary: 1.00, kesBatasUpah: 12000000,          // % BPJS Kesehatan + batas upah
  biayaJabatanPersen: 5, biayaJabatanMaksBulan: 500000             // utk true-up Desember (maks Rp6jt/thn)
};

function round(n) { return Math.round(Number(n) || 0); }
function pct(base, rate) { return (Number(base) || 0) * (Number(rate) || 0) / 100; }

/*
 * Hitung iuran BPJS 1 karyawan utk 1 bulan.
 *   upah   : upah dasar iuran (default = gaji pokok)
 *   config : override DEFAULT_CONFIG (tarif/batas yang diatur pengguna)
 *   opt    : { jkkClass:'I'..'V' | jkkRate:angka, ikutJKK, ikutJKM, ikutJHT, ikutJP, ikutKes }
 *            flag ikut* default true (undefined dianggap ikut).
 */
function hitung(upah, config, opt) {
  const c = Object.assign({}, DEFAULT_CONFIG, config || {});
  c.jkkClasses = Object.assign({}, DEFAULT_CONFIG.jkkClasses, (config && config.jkkClasses) || {});
  const o = opt || {};
  upah = Number(upah) || 0;
  const jkkRate = (o.jkkClass && c.jkkClasses[o.jkkClass] !== undefined) ? c.jkkClasses[o.jkkClass] : (Number(o.jkkRate) || 0);
  const jpBase = Math.min(upah, Number(c.jpBatasUpah) || upah);
  const kesBase = Math.min(upah, Number(c.kesBatasUpah) || upah);

  const r = {
    jkk:       o.ikutJKK !== false ? round(pct(upah, jkkRate)) : 0,
    jkm:       o.ikutJKM !== false ? round(pct(upah, c.jkm)) : 0,
    jhtPerush: o.ikutJHT !== false ? round(pct(upah, c.jhtPerush)) : 0,
    jhtKary:   o.ikutJHT !== false ? round(pct(upah, c.jhtKary)) : 0,
    jpPerush:  o.ikutJP !== false ? round(pct(jpBase, c.jpPerush)) : 0,
    jpKary:    o.ikutJP !== false ? round(pct(jpBase, c.jpKary)) : 0,
    kesPerush: o.ikutKes !== false ? round(pct(kesBase, c.kesPerush)) : 0,
    kesKary:   o.ikutKes !== false ? round(pct(kesBase, c.kesKary)) : 0
  };
  r.tambahBruto      = r.jkk + r.jkm + r.kesPerush;        // premi perusahaan yg menambah bruto PPh 21 bulanan
  r.potonganKary     = r.jhtKary + r.jpKary + r.kesKary;   // total potongan dari karyawan (utk slip)
  r.pengurangTahunan = r.jhtKary + r.jpKary;               // pengurang penghasilan tahunan (Desember)
  r.totalPerush      = r.jkk + r.jkm + r.jhtPerush + r.jpPerush + r.kesPerush;
  return r;
}

module.exports = { DEFAULT_CONFIG, hitung };
