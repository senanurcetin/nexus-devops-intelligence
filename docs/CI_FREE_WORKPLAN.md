# NEXUSENA DevOps Intelligence — CI'sız ürün geliştirme planı

**Revizyon:** 13 Ekim 2026 · **Depo:** https://github.com/senanurcetin/nexusena-devops-intelligence  
**Çalışma modeli:** GitHub üzerinde sürüm kontrollü geliştirme; kısa süreli bulut sandbox'larında manuel doğrulama. Kullanıcının bilgisayarına kurulum yok.  
**İlk sürüm hedefi:** Public GitHub repository'lerinde CI geçmişi, açık PR durumları ve kanıta dayalı öncelikli inceleme önerilerini güvenilir biçimde sunan, halka açık, salt okunur MVP.

## Güvenlik güncellemesi — 13 Ekim 2026

- [x] [PR #3](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/3) birleştirildi; [issue #2](https://github.com/senanurcetin/nexusena-devops-intelligence/issues/2) çözüldü.
- [x] Next.js `15.5.27`, PostCSS `8.5.30` ve Sharp `0.35.5`; `package.json` ile npm'in oluşturduğu `package-lock.json` birlikte commit edildi.
- [x] Yeni dalın commit'inden temiz `npm ci --no-audit --no-fund`, `npm test` (**33/33**), `npm run typecheck` ve `npm run build` başarılı.
- [x] `npm audit --omit=dev --json`: doğrulama anında **0 üretim bağımlılığı bulgusu** (önce 1 kritik + 2 yüksek).
- [x] **Bağımsız paneller ve WAF 429 gösterimi:** [PR #8](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/8) birleştirildi. 6 yeni test dahil **39/39 başarılı**, TypeScript/build geçti ve full npm audit 0 bulgu gösterdi. Chromium 375/768/1440 üzerinde mocked Actions 503 + geciken PR 429 davranışı, axe A/AA 0 ihlal. [QA kanıtı](independent-panel-qa-2026-10-13.md).
- [x] **Güvenlik HTTP başlıkları:** [PR #9](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/9) `main` dalına birleştirildi. 2 yeni test dahil **41/41 başarılı**, TypeScript/build/tam npm audit ve canlı veriye dayalı HTTP smoke testi geçti. CSP yalnızca frame/object/base politikalarını içeriyor; tam script/style CSP veya WAF etkinleştirmesi değildir.
- [x] **Firefox tarayıcı kontrolü:** Firefox 157 + axe-core, 375/768/1440 genişliklerde HTTP 200, yatay taşma yok, form doğrulaması ve klavye odağı başarılı; otomatik WCAG A/AA **0 ihlal**. [Kanıt](firefox-browser-qa-2026-10-13.md). API yanıtları kontrollü 503 mock idi; gerçek API smoke testi ayrı.
- [x] **Actions sonuç sınıflandırması:** [PR #10](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/10) ile `cancelled/skipped/neutral` bekleyen sayılmıyor, tamamlanmış `timed_out/startup_failure` hata sayılıyor. 4 yeni test dahil **45/45** başarılı, TypeScript/build/HTTP smoke geçti.
- [x] **WebKit motoru:** WebKit 27.2 ve axe-core 4.11 ile 375/768/1440 px'de yatay taşma ve JavaScript hatası yok, klavye odağı ve form hataları doğru, otomatik WCAG A/AA **0 ihlal**. [Kanıt](webkit-browser-qa-2026-10-13.md).
- [ ] **Yayın engelleri devam ediyor:** Vercel genelinde API hız sınırı ([issue #7](https://github.com/senanurcetin/nexusena-devops-intelligence/issues/7)), kapsamlı manuel ekran okuyucu/cross-browser kontrolü ve manuel preview uçtan uca doğrulaması.
- [x] **Tailwind CSS 4.3.3 geçişi:** [PR #6](https://github.com/senanurcetin/nexusena-devops-intelligence/pull/6) birleştirildi; [issue #4](https://github.com/senanurcetin/nexusena-devops-intelligence/issues/4) kapatıldı. Tam `npm audit` (geliştirme bağımlılıkları dahil) kontrol anında **0 bulgu** verdi; 33/33 test, typecheck ve build başarılı.

## 0. Doğrulanmış mevcut durum

| Bileşen | Durum | Kanıt |
| --- | --- | --- |
| Bağımsız açık kaynak repo | TAMAM | Ops-Copilot'dan ayrı GitHub deposu |
| Next.js 15.5.27 dashboard | KODLANDI | `src/app/page.tsx` |
| Actions + PR API | KODLANDI | `src/app/api/public-*/route.ts` |
| Durum sınıflandırması ve öneriler | KODLANDI | `src/lib/` |
| Bağımlılık kilidi | TAMAM | `package-lock.json`, commit `4b87e6d` |
| Temiz kurulum | BAŞARILI | Bulutta `npm ci --no-audit --no-fund`, 107 paket |
| Unit testler | BAŞARILI | Son cloud çalıştırmasında 45/45 |
| TypeScript + Next.js production build | BAŞARILI | Manuel `npm run typecheck` ve `npm run build` |
| Gerçek HTTP smoke | BAŞARILI | Ana sayfa 200, hatalı input 400, 10 workflow ve 5 PR örneği |
| GitHub Actions / CircleCI | KULLANILMADI | Depoda workflow config yok |
| Route-handler entegrasyon testleri | TAMAM | Gerçek NextRequest/NextResponse kullanılarak mock yanıt testleri; 33 test başarılı |
| Etkileşimli browser / erişilebilirlik testi | KISMİ TAMAM | Chromium 375/768/1440 responsive, repo değiştirme; axe WCAG 2/2.1 A/AA kontrolünde 375/1440 için 0 ihlal; manuel ekran okuyucu ve cross-browser bekliyor |
| Halka açık yayın | EKSİK | Vercel NEXUSENA projesi henüz canlı değil |

**Not:** Güncel Tailwind 4 kodu 33/33 test, tam TypeScript, production build, tam npm audit ve browser/axe kontrollerinden manuel bulut ortamında geçti. Ayrıntılar: [browser QA kaydı](tailwind4-browser-audit-2026-10-13.md). Bu bir public deploy veya tüm erişilebilirlik kriterlerinin manuel onayı değildir.

## Kalan yayın öncesi güvenlik işleri

- [ ] **Vercel WAF:** Hobby planda kullanılabilen tek bir rate-limit kuralıyla her iki public API endpoint'ini kapsa. Kuralı yayınlamadan önce Vercel fiyatlandırma koşullarını ve olası kullanım ücretlerini değerlendir. [Issue #7](https://github.com/senanurcetin/nexusena-devops-intelligence/issues/7).
- [ ] **Tarayıcı kapsamı:** Chromium responsive, form validasyonu, geçerli repo seçimi ve eski yanıt yarış durumu geçti; manuel ekran okuyucu, kapsamlı klavye ve cross-browser denetimi devam ediyor. [Issue #5](https://github.com/senanurcetin/nexusena-devops-intelligence/issues/5).
- [ ] **Manuel preview:** Gerekli kontrollerden sonra yalnızca ayrı NEXUSENA Vercel projesinden, Git auto-deploy olmadan paylaşılabilir önizleme üret; URL'yi gerçek browser ve HTTP testlerinden geçir.

## Değişmez kısıtlar

1. **GitHub Actions, CircleCI, GitLab CI ve benzeri CI çalıştırılmayacak**; workflow config dosyası eklenmeyecek.
2. Kullanıcının bilgisayarında terminal, npm kurulumu veya yerel çalışma talep edilmeyecek.
3. Ops-Copilot'a yeni NEXUSENA ürün kodu eklenmeyecek.
4. GitHub'a kod gönderilebilir; her değişiklikten sonra manuel cloud doğrulama yapılacak. Git tabanlı otomatik Vercel dağıtımı açılmayacak.
5. Public MVP yalnızca anonim, sınırlandırılmış ve salt okunur GitHub REST API erişimi kullanacak. Tokenlar istemciye iletilmeyecek.
6. GitHub PR mergeability belirsizliği, gerçek CI testi ve faturalandırma dakika bilgisi olduğu izlenimi oluşturulmayacak.
7. Vercel sandbox saatleri ve olası ücretlendirme göz önünde tutulacak; kullanılmayan oturum kapatılacak.

## Sprint 1 — API güvenilirliği ve güvenlik (P0, ilk sırada)

| İş | Geliştirme | Doğrulama / tamamlanma koşulu |
| --- | --- | --- |
| API-01 | Next.js `/api/public-actions` ve `/api/public-prs` route-handler testleri | Mock GitHub yanıtları üzerinden 200/400/404/429/502/503/504 davranışları ve cache header'ları doğrulansın |
| API-02 | GitHub erişim / kota / bağlantı / bozuk JSON senaryolarını endpoint düzeyinde ele alma | Rate-limit 403 ve 429 ayırt edilsin; 5xx veya zaman aşımında güvenli hata çıktısı üretilecek |
| API-03 | PR listesi ve detay fan-out'ı, upstream kimlik/URL validasyonu | En fazla 1 Actions GET; PR için en fazla 1 liste + 5 detay GET; uyumsuz veri başarılı merge olarak görünmesin |
| SEC-01 | Anonim endpoint kötüye kullanım ve eşzamanlı istek incelemesi | Trafik kısıtları, caching, kullanıcıya hata iletimi belgelensin; gerekiyorsa yayın öncesi platform düzeyinde koruma |
| SEC-02 | Dependency, log ve secrets incelemesi | Tarayıcı bundle'ında token bulunmasın, `npm ci` tekrarlanabilir olsun; `npm audit` salt okunur biçimde değerlendirilsin |

**Sprint geçiş kriteri:** Adapter + route testleri hatasız, TypeScript ve build başarılı, hata yanıtları veri sızıntısı yapmıyor. Geliştirme ortamı yalnızca manuel çalıştırılacak.

## Sprint 2 — Ürün arayüzü ve UX (P1)

| İş | Geliştirme | Doğrulama |
| --- | --- | --- |
| UX-01 | Desktop / tablet / mobil düzeni, metin ve kart taşmaları | 1440, 768 ve 375 px kontrolü |
| UX-02 | Repo seçme, loading, retry, boş veri, API kesintisi ekranları | Actions ve PR panellerinin bağımsız hata durumları |
| UX-03 | Hızlı repo değiştirmede stale response ve cancel yönetimi | Eski repo verileri yeni repo adıyla görüntülenmeyecek |
| A11Y-01 | Form etiketleri, klavye, odak halkası, kontrast, ekran okuyucu mesajları | Klavye + erişilebilirlik incelemesi; kritik hata kalmasın |
| UX-04 | GitHub'a giden linkler, tutarlı CI/PR terimleri, örneklem uyarısı | Her önerinin özgün kanıt linki var; gerçek dışı tasarruf veya AI teşhisi yok |

**Sprint geçiş kriteri:** Manuel bulut tarayıcı kontrolünde temel kullanıcı akışı mobil ve masaüstünde tamamlanır.

## Sprint 3 — Uçtan uca doğrulama (P1)

- [ ] Temiz branch/checkout'ta **`npm ci --no-audit --no-fund`**.
- [ ] **`npm test`**, **`npm run typecheck`**, **`npm run build`** çalıştır; gerçek sonuçları kaydet.
- [ ] `npm run start` altında **`npm run smoke:http`**; canlı public API ve güvenli hatalı input kontrolü.
- [ ] Tarayıcı üzerinden public repo/boş repo/hatalı repo/repo değişimi/PR linkleri testleri.
- [ ] En az bir büyük ve bir küçük ekran boyutunda browser console kontrolü; kritik JS ve accessibility hataları çözülmüş olsun.
- [ ] `git diff`, bağımlılık değişimleri ve sırların yanlışlıkla commit edilmediği kontrol edilsin.

**Sprint geçiş kriteri:** Test + build + HTTP + browser kontrolleri raporlanabilir biçimde başarılı. Başarısız durumlar düzeltilmeden yayın yapılmayacak.

## Sprint 4 — Yayın hazırlığı ve manuel preview (P1)

- [ ] Ayrı Vercel NEXUSENA projesini kontrol et: `prj_sbU4ylt4OV4fLkcog3VpSr2fEXYe`. Proje Ops-Copilot'a bağlı olmayacak.
- [ ] Mevcut Vercel Hobby kota ve maliyet koşullarını kontrol et. **Git push ile otomatik deploy kapalı kalacak.**
- [ ] Kaynağı doğrulanan SHA'dan **tek seferlik manuel preview** dağıtımı oluştur.
- [ ] Preview URL'sinde gerçek API ve browser kontrolünü yeniden yap.
- [ ] `CHANGELOG.md`, `README.md`, `SECURITY.md` ve support bilgilerini son sürüme göre güncelle.
- [ ] Sürüm onay kriterleri sağlanırsa `v0.1.0` tag/release oluştur; aksi halde preview veya kodu production-ready olarak ilan etme.

**Sprint geçiş kriteri:** Çalışan paylaşılabilir preview, doğrulanan commit SHA ile eşleşiyor; son kullanıcı kendi bilgisayarına kurulum yapmadan deneyebiliyor.

## Sprint 5 — MVP sonrası (P2; ilk yayın için engelleyici değil)

- [ ] En az yetkiyle private repository desteği veren GitHub App.
- [ ] CircleCI'nin **sadece API verilerini okuma** entegrasyonu; CircleCI pipeline'ı çalıştırma değil.
- [ ] Depo bazında tarihsel hata eğilimleri, latency ve örneklem kapsamı.
- [ ] Kanıta dayalı AI kök-neden önerisi; özel log redaksiyonu ve kullanıcı onayı.
- [ ] GitHub Marketplace / CLI paketleme ve gerçek kullanım geri bildirimine dayalı fiyatlandırma.

## İş sırası ve takip yöntemi

**Şimdi yapılacak sıra:** API-01 → API-02 → API-03 → SEC-01 → SEC-02 → UX-01 → UX-02 → UX-03 → A11Y-01 → UX-04 → Sprint 3 doğrulaması → Sprint 4 manuel preview.

Her iş için: kod değişikliği → ilgili test → kısa süreli Vercel Sandbox'ta manuel test/build → GitHub commit/PR → dokümantasyon. Mümkün olduğunda bağımsız feature branch + PR kullan; otomatik check gerektirme. Doğrulanmış değişiklikler gerekli incelemeden sonra manuel birleştirilebilir.

## MVP tamamlanma tanımı

**MVP tamamlandı** demek için: API route testleri ve güvenlik incelemesi, 33 mevcut test dahil tüm güncel testlerin geçmesi, temiz `npm ci`, tam typecheck ve build, mobil/masaüstü browser QA, hatasız manuel HTTP testi ve kamuya açık çalışan preview gerekir. Repo dosyalarının varlığı veya başarılı build tek başına ürünün yayına hazır olduğu anlamına gelmez.
