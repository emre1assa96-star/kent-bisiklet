/* script.js - Kent Bisiklet Kiralama mantığı
   Ücret hesabı, bakiye kuralları, kiralama ve teslim işlemleri burada.
   Tasarım için bu dosyaya dokunmaya gerek yok. */
const MIN_BAKIYE = 20, ILK_SURE = 30, ILK_UCRET = 15, BLOK = 15, BLOK_UCRET = 7;

const S = {
  kartlar: { "5501": 85, "5502": 10, "5503": 200 },
  borc: {},
  aktif: {},
  ist: {}
};
for (let i = 1; i <= 8; i++) S.ist[i] = i <= 6 ? 19 : 18; // toplam 150
try {
  const k = JSON.parse(localStorage.getItem("kbk") || "null");
  if (k && k.kartlar && k.ist) Object.assign(S, k);
} catch (e) {}
function kaydet() {
  try { localStorage.setItem("kbk", JSON.stringify(S)); } catch (e) {}
}

function ucret(dk) {
  if (dk <= ILK_SURE) return ILK_UCRET;
  return ILK_UCRET + Math.ceil((dk - ILK_SURE) / BLOK) * BLOK_UCRET;
}

const $ = id => document.getElementById(id);
function mesaj(ok, text) {
  const m = $("msg");
  m.className = ok ? "ok" : "err";
  m.textContent = text;
}

function baslat() {
  const kart = $("k1").value.trim(), ist = Number($("i1").value);
  if (!(kart in S.kartlar)) return mesaj(false, "Kart bulunamadı.");
  if (S.aktif[kart]) return mesaj(false, "Bu kartla zaten aktif bir kiralama var.");
  if (S.borc[kart]) return mesaj(false, "Kartta " + S.borc[kart] + " TL borç var. Önce bakiye yüklenmeli.");
  if (S.kartlar[kart] < MIN_BAKIYE)
    return mesaj(false, "Bakiye yetersiz (" + S.kartlar[kart] + " TL). Kiralama için en az " + MIN_BAKIYE + " TL gerekli.");
  if (S.ist[ist] === 0) return mesaj(false, "Bu istasyonda boş bisiklet yok.");
  S.ist[ist]--;
  S.aktif[kart] = { ist: ist, t: Date.now() };
  mesaj(true, "Kiralama başladı. Kart " + kart + ", istasyon " + ist + ".");
  render();
}

function teslim() {
  const kart = $("k2").value.trim(), ist = Number($("i2").value);
  if (!S.aktif[kart]) return mesaj(false, "Bu kartta aktif kiralama yok.");
  const sureGirdi = $("s2").value.trim();
  const dk = sureGirdi !== "" ? Math.max(0, Number(sureGirdi)) : (Date.now() - S.aktif[kart].t) / 60000;
  delete S.aktif[kart];
  const tutar = ucret(dk);
  const bakiye = S.kartlar[kart];
  const kesilen = Math.min(tutar, bakiye);      // bakiye eksiye düşmez
  S.kartlar[kart] = bakiye - kesilen;
  const borc = tutar - kesilen;
  if (borc > 0) S.borc[kart] = (S.borc[kart] || 0) + borc;
  S.ist[ist]++;
  let t = "Teslim alındı. Süre: " + Math.ceil(dk) + " dk, ücret: " + tutar + " TL, kalan bakiye: " + S.kartlar[kart] + " TL.";
  if (borc > 0) t += " Bakiye yetmedi, " + borc + " TL borç kaydedildi.";
  mesaj(true, t);
  render();
}

function yukle() {
  const kart = $("k3").value.trim(), miktar = Number($("m3").value);
  if (!(kart in S.kartlar)) return mesaj(false, "Kart bulunamadı.");
  if (!(miktar > 0)) return mesaj(false, "Yüklenecek tutar 0’dan büyük olmalı.");
  let kalan = miktar;
  const borc = S.borc[kart] || 0;
  if (borc) {
    const odenen = Math.min(borc, kalan);
    kalan -= odenen;
    if (borc - odenen === 0) delete S.borc[kart]; else S.borc[kart] = borc - odenen;
  }
  S.kartlar[kart] += kalan;
  mesaj(true, "Yükleme tamamlandı. Yeni bakiye: " + S.kartlar[kart] + " TL.");
  render();
}

function renderAktif() {
  const kartlar = Object.keys(S.aktif);
  $("aktifSayi").textContent = kartlar.length;
  $("aktif").innerHTML = kartlar.length ? kartlar.map(k => {
    const a = S.aktif[k], dk = (Date.now() - a.t) / 60000;
    const bas = new Date(a.t).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    return "<tr><td>" + k + "</td><td>İstasyon " + a.ist + "</td><td>" + bas + "</td><td>" +
      Math.ceil(dk) + " dk</td><td>" + ucret(dk) + " TL</td></tr>";
  }).join("") : "<tr><td colspan='5'>Şu an aktif kiralama yok.</td></tr>";
}

function yeniKart() {
  const kart = $("k4").value.trim();
  const b = $("m4").value.trim() === "" ? 0 : Number($("m4").value);
  if (!/^\d{4,10}$/.test(kart)) return mesaj(false, "Kart numarası 4 ile 10 haneli rakamlardan oluşmalı.");
  if (kart in S.kartlar) return mesaj(false, "Bu kart numarası zaten kayıtlı.");
  if (!(b >= 0)) return mesaj(false, "Başlangıç bakiyesi 0 veya daha büyük olmalı.");
  S.kartlar[kart] = b;
  mesaj(true, "Kart " + kart + " eklendi. Bakiye: " + b + " TL." +
    (b < MIN_BAKIYE ? " Kiralama için en az " + MIN_BAKIYE + " TL yüklenmeli." : ""));
  $("k4").value = ""; $("m4").value = "";
  render();
}

function render() {
  kaydet();
  renderAktif();
  $("kartlar").innerHTML = Object.keys(S.kartlar).map(k =>
    "<tr><td>" + k + "</td><td>" + S.kartlar[k] + " TL</td><td>" + (S.borc[k] || 0) +
    " TL</td><td>" + (S.aktif[k] ? "Kirada (ist. " + S.aktif[k].ist + ")" : "Boşta") + "</td></tr>"
  ).join("");
  $("ist").innerHTML = Object.keys(S.ist).map(i =>
    "<div>İstasyon " + i + "<strong>" + S.ist[i] + "</strong></div>").join("");
  $("toplam").textContent = Object.values(S.ist).reduce((a, b) => a + b, 0) +
    Object.keys(S.aktif).length;
}

["i1", "i2"].forEach(id => {
  $(id).innerHTML = Object.keys(S.ist).map(i => "<option value='" + i + "'>İstasyon " + i + "</option>").join("");
});
$("b1").onclick = baslat;
$("b2").onclick = teslim;
$("b3").onclick = yukle;
$("b4").onclick = yeniKart;
setInterval(renderAktif, 15000);
render();
