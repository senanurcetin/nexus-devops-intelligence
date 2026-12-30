# Altı aylık öneri: Codex odaklı, kanıta dayalı içerik programı

> Plan taslağı — Codex Ambassador başvurusunun kabul/ret sonucu bilinmiyor. Dönem 2026 Kasım – 2027 Nisan olarak varsayıldı; resmî dönem başladığında tarihler güncellenecek. İlk kamuya açık kod ve GitHub eğitim dosyaları #90–#92 ile birleştirildi. Video veya sosyal medya gönderisi henüz yayımlanmadı. Codex kullanım kanıtı, ilk GPT-6 kaynak düzeltmesinden ayrı tutulur.

## Aylık teslimatlar

| Ay (önerilen) | Teknik hedef / öğrenme çıktısı | Kaynak | Kanıt / tamamlanma şartı | Durum |
|---|---|---|---|---|
| 2026-11 | Test-first regresyon: güvenilmeyen GitHub tarihini fail → pass doğrula | NEXUSENA DevOps Intelligence | Gerçek Codex oturumu + hedef/full test + PR + kamuya açık Türkçe eğitim | KOD + GITHUB EĞİTİMİ BİRLEŞTİ (#90–#92); tarihsel 241/241 test ve o gün audit 0; ayrı gerçek Codex MXC oturumunda 4 FAIL / 2 PASS → 6/6 PASS; [son CI](https://github.com/senanurcetin/nexusena-devops-intelligence/actions/runs/41116629184) 389/389 test PASS. **Yeni video veya topluluk yayını henüz yok** |
| 2026-12 | Python'da gerçek hata analizi ve deterministik test | xarray / pyjanitor uygun issue | Açık issue, bağımsız Codex oturumu, pytest, maintainer review | PLAN |
| 2027-01 | Var olan read-only GitHub Actions CI üzerinde güvenli test ve kaynak izi öğretimi | NEXUSENA veya izinli OSS repo | Mevcut CI YAML ve gerçek run kanıtının yorumlanması; yeni ücretli iş veya manuel dispatch ancak ayrı onayla | PLAN — otomatik Node quality CI Ekim 2026'da zaten kuruldu |
| 2027-02 | Veri bilimi reproducibility / sentetik fixture doğruluğu | Seçilecek açık kaynak data repo | Deterministik test, before/after, lisans uyumluluğu | PLAN |
| 2027-03 | AI destekli yazılımda güvenlik ve kaynak doğrulaması | Public MIT proje | Güvenlik sınırları, testler, gerçek Codex ve inceleme | PLAN |
| 2027-04 | Uçtan uca OSS PR ve geriye dönük dersler | Açık issue ve bakımlı upstream | Merge edilmeyi beklemeden açıklanan PR statüsü, bakımcı geri bildirimi | PLAN |

## İçerik kartı şablonu

| Alan | Doldurulacak bilgi |
|---|---|
| İçerik ID, başlık, hedef kitle | Ör. NEX-CODEX-001; Türkçe giriş/orta seviye |
| Öğrenme çıktısı, yöntem | Somut yeniden üretim, değişiklik, test |
| Kaynak repo, issue, PR, tam SHA | GitHub permalink ve gözden geçirme durumu |
| Codex kullanım kanıtı | Gerçek oturum tarihi, model/araç, redakte edilmiş komut/prompt, kayıt referansı; yoksa YOK |
| Test ve kalite doğrulama | Komut, çalıştırılan cihaz/ortam, çıkış kodu, PASS/FAIL/NOT RUN |
| İçerik ve video hazırlığı | DRAFT / REVIEW / PUBLISHED; yayın URL'si |
| Yayın tarihi ve dil | Yalnızca gerçekleşince ekle |
| Topluluk geri bildirimi | Doğrulanmış soru/yorum ve bağlantısı, uydurma takipçi yok |
| Revizyon ihtiyacı, sorumlu | Tek bir sonraki teknik adım, güncelleme zamanı |

## Kalite ve gizlilik kapıları

1. Kodun özgün tarihçesini ve lisansını kontrol et; başka modelin ürettiği değişikliği Codex'e atfetme.
2. Issue/PR çakışmasını, aktif branch ve review durumunu sorgula; default branch'e doğrudan yazma.
3. Redakt edilmiş sentetik fixture ve çalışma çıktısıyla hatayı önce göster.
4. Test, typecheck, build, audit ve CI bilgisini ayrı ayrı PASS/FAIL/NOT RUN olarak raporla; eski test sonuçlarını yeni HEAD'e mal etme.
5. Secrets, kişisel veriler, private ticari kaynaklar, ücretli altyapı ve Production için ayrı gözden geçirme/izin gerekir.
6. Gerçekten yayımlanmamış video, LinkedIn gönderisi, topluluk etkisi veya elçilik kabulü ilan etme.

## Mevcut örnek için durum — 27 Ekim 2026

- NEX-CODEX-001: [#90](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/90) ilk kaynak düzeltmesi ve Türkçe eğitim, [#91](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/91) güvenlik yaması, [#92](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/92) Codex kaynak incelemesi destekli sınır testi **main'e birleştirildi**.
- Node v22.16.0 üzerinde önce 1/2 PASS, sonra 2/2 PASS; Windows Node v24.13.0 üzerinde GitHub kod SHA ba1974f1...: hedef 2/2, tam npm testi 240/240, typecheck ve build PASS.
- Codex CLI 0.164.0 için farklı oturum kanıtları vardır: [kaynak-tabanlı sınır önerileri ve sandbox tarafından engellenen ilk shell denemesi](CODEX_INDEPENDENT_TEST_FIRST_EVIDENCE_20261027.md) ile [ayrı sonraki Windows MXC oturumunda Codex'in gerçekten test yazıp çalıştırdığı, yama uygulayıp tekrar çalıştırdığı 4 FAIL/2 PASS → 6/6 PASS deney](CODEX_MXC_NATIVE_TEST_FIRST_PROOF_20261027.md). İkinci yama zaten birleştirilmiş #90 düzeltmesini tekrarladığı için PR yapılmadı; video kaydı hâlâ yok.
- Teknik rehber ve ilk katkı bağlantıları main'de herkese açık. LinkedIn ve video materyalleri yalnızca taslak durumundadır; yayına alındıkları iddia edilmez.
- Tarihsel Next.js 15.5.27 güvenlik bulgusu #91 ile giderildi; o tarihteki **241/241 test ve npm audit 0** yalnızca eski commit'e ait. [Nihai PR #100 GitHub CI kaydı](https://github.com/senanurcetin/nexusena-devops-intelligence/actions/runs/41116629184), final PR SHA `6621e702ab6fc758334ddc033fa58d39199955a1` üzerinde **389/389 test, temiz npm ci, typecheck ve build PASS** gösterir. Bu, yeni bir bağımlılık audit'i, insan erişilebilirlik/cihaz onayı veya korumalı Production/Preview/Docker kabulü değildir.

## 30 Ekim 2026 — yeni kaynak kanıtı ve başvuru durumu

- Açık kaynak güven sınırı çalışması [#100](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/100) birleştirildi. Son PR commit'i `6621e702ab6fc758334ddc033fa58d39199955a1`, merge commit'i `74dac35591bb29f91afbcc8f89ee59aee95e6d28`.
- [GitHub Actions run 41116629184](https://github.com/senanurcetin/nexusena-devops-intelligence/actions/runs/41116629184) Node 24: `npm ci`, **389/389** Node testi, `npm run typecheck`, `npm run build` **PASS**. Bu PR'ın kaynak değişikliği GPT-6 desteklidir; otomatik olarak Codex'e atfedilmez.
- Türkçe [başvuru portföyü](CODEX_AMBASSADOR_PUBLIC_PORTFOLIO_20261030.md), [tarih testi eğitimi](CODEX_TIMESTAMP_REGRESSION_TUTORIAL_TR.md) ve [yayın kiti](CODEX_TIMESTAMP_PUBLICATION_KIT.md) kamuya açıktır. **Kişisel tanıtım videosu, çekilmiş teknik demo, dış topluluk gönderisi ve kabul kararı doğrulanmamıştır.**
- Geçmişteki gerçek Codex CLI uygulama kanıtı ayrıca korunur; GitHub kaynak kalite CI'ı bir Codex CLI oturumu olarak etiketlenmez.

## 2 Kasım 2026 — Yeni native Codex eğitim kilometre taşı

- [x] **Gerçek native Codex kaynağı:** [Birleştirilmiş PR #152](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/152), Windows MXC + Codex CLI 0.166.0. `user.login` alanı sayı/nesne/dizi olarak döndüğünde audit'in `TypeError` ile çökmesini engelleyen `typeof` sınırı ve 6 çevrimdışı test bizzat Codex tarafından yazıldı. Kaydedilen gerçek adımlar **20 PASS → 20 PASS / 6 FAIL → 26/26 PASS**; bağımsız rehber testiyle **31/31 PASS**. [Doğrudan PR commit'i için GitHub CI](https://github.com/senanurcetin/nexusena-devops-intelligence/actions/runs/41512749583) başarıyla tamamlandı. Commit/PR yönetimi ChatGPT tarafından yapıldı; bu, model yazarlığıyla karıştırılmıyor.
- [x] **Tekrar üretilebilir Türkçe/İngilizce eğitim:** [Malform Search author workshop](CODEX_NATIVE_MXC_MALFORMED_AUTHOR_WORKSHOP_TR_EN.md). Eski kaynak commit'i üzerinde yalnızca yeni regresyon dosyasını kullanarak aynı başarısızlığı gösterir, ardından birleşmiş düzeltmeyi doğrular. Eğitim içeriğinin GitHub'da bulunması **harici topluluk erişimi veya gerçek video yayını kanıtı değildir**.
- [ ] **İnsan tarafından yapılacaklar:** Gerçek kısa tanıtım videosu, erişilebilir yayın bağlantısı, bir topluluk platformunda gerçek paylaşım ve gerçek geri bildirim; program kabulü ayrıca doğrulanmalı. [Resmî Codex Ambassadors sayfası](https://developers.openai.com/community/codex-ambassadors) 2 Kasım kontrolünde **başvurular kapalı** bildiriyor; kullanıcı adına başvuru veya kabul iddiası yok.
