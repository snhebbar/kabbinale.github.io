/**
 * Kabbinale Eco-Portal Core Application Engine
 * Separated JS module loading i18n & dynamic content from data/json/
 * Requirements: REQUIREMENTS#20261202P1621.1 - 1621.5
 */

let dictionary = {};
let eventsDatabase = [];
let newsDatabase = [];
let wellwishersData = { slides: [], items: [] };
let galleryData = { slides: [], items: [] };
let activeEventFilterScope = "all";

// Fallback Limelight Data Store (preserved from existing implementation)
const limelightData = [
    {
        title: { English: "Vittalagundi Cascade Hidden Falls", Kannada: "ವಿಟ್ಠಲಗುಂಡಿ ಗುಪ್ತ ಜಲಪಾತ" },
        category: { English: "Tourist Spots", Kannada: "ಪ್ರವಾಸಿ ತಾಣಗಳು" },
        belongs: { English: "Village Nature Reserve", Kannada: "ಗ್ರಾಮ ಪ್ರಕೃತಿ ಮೀಸಲು" },
        date: "2026-05-20",
        briefDesc: {
            English: "A breathtaking wilderness water stream nestled perfectly within ancient rocks near the foothill parameters.",
            Kannada: "ತಪ್ಪಲಿನ ಪ್ರಾಚೀನ ಬಂಡೆಗಳ ನಡುವೆ ಸುಂದರವಾಗಿ ನೆಲೆಗೊಂಡಿರುವ ಮನಮೋಹಕ ನೈಸರ್ಗಿಕ ಜಲಧಾರೆ."
        },
        detailedDesc: {
            English: "The Vittalagundi Cascade remains an unblemished geological treasure, surrounded by rare native orchids and ancient deep roots. Visitors are advised to seek native community route guides to ensure zero structural pollution remains across the sensitive biodiversity stream.",
            Kannada: "ವಿಟ್ಠಲಗುಂಡಿ ಜಲಪಾತವು ಅಪರೂಪದ ಸ್ಥಳೀಯ ಆರ್ಕಿಡ್‌ಗಳು ಮತ್ತು ಪ್ರಾಚೀನ ಮರಗಳಿಂದ ಸುತ್ತುವರೆದಿರುವ ಕಳಂಕರಹಿತ ಭೂವೈಜ್ಞಾನಿಕ ಸಂಪತ್ತಾಗಿದೆ. ಸೂಕ್ಷ್ಮ ಜೀವವೈವಿಧ್ಯದ ಹರಿವಿಗೆ ಯಾವುದೇ ಮಾಲಿನ್ಯವಾಗದಂತೆ ನೋಡಿಕೊಳ್ಳಲು ಸ್ಥಳೀಯ ಮಾರ್ಗದರ್ಶಕರ ನೆರವು ಪಡೆಯಲು ಸಂದರ್ಶಕರಿಗೆ ಸೂಚಿಸಲಾಗಿದೆ."
        },
        largeImg: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80"
    }
];

function getCurrentLang() {
    const selector = document.getElementById("localization-trigger-node");
    return (selector && selector.value) ? selector.value : "English";
}

function getLocalizedText(field, lang, fallback = "") {
    if (field === null || field === undefined) return fallback;
    if (typeof field === "string") return field;
    if (typeof field === "object") {
        return field[lang] || field["English"] || fallback;
    }
    return String(field);
}

function escapeAttr(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

async function fetchJsonResource(url) {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) {
        throw new Error(`Failed to load ${url}: ${response.status}`);
    }
    return await response.json();
}

async function initializePortalData() {
    try {
        const [i18nRes, eventsRes, newsRes, wwRes, galRes] = await Promise.all([
            fetchJsonResource("data/json/i18n.json"),
            fetchJsonResource("data/json/events.json"),
            fetchJsonResource("data/json/news.json"),
            fetchJsonResource("data/json/wellwishers.json"),
            fetchJsonResource("data/json/gallery.json")
        ]);

        dictionary = i18nRes || {};
        eventsDatabase = Array.isArray(eventsRes) ? eventsRes : (eventsRes.items || []);
        newsDatabase = Array.isArray(newsRes) ? newsRes : (newsRes.items || []);
        wellwishersData = {
            slides: wwRes.slides || [],
            items: wwRes.items || []
        };
        galleryData = {
            slides: galRes.slides || [],
            items: galRes.items || []
        };
    } catch (err) {
        console.error("Error loading JSON datasets. Ensure the portal is served over HTTP/HTTPS or check data/json/ paths:", err);
    }

    const currentLang = getCurrentLang();
    renderAllDynamicSections(currentLang);
    triggerLocalizationMapping(currentLang);
}

function renderAllDynamicSections(lang) {
    injectEventsFramework(lang);
    injectNewsFramework(lang);
    injectWellWishersFramework(lang);
    injectGalleryFramework(lang);
}

// 1. Dynamic Events Renderer (Controlled by order & visible flags in data/json/events.json)
function injectEventsFramework(lang) {
    const grid = document.getElementById("events-grid-engine");
    if (!grid) return;
    grid.innerHTML = "";

    const d = dictionary[lang] || dictionary["English"] || {};
    const detailsBtnLabel = d.eventDetailsBtn || (lang === "Kannada" ? "ವಿವರಗಳು" : "Details");

    const activeEvents = eventsDatabase
        .filter(item => item.visible !== false)
        .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

    activeEvents.forEach(evt => {
        const col = document.createElement("div");
        col.className = "col-md-6 col-lg-4 targeted-event-card";
        col.setAttribute("data-origin", evt.origin || "village");

        if (activeEventFilterScope !== "all" && (evt.origin || "village") !== activeEventFilterScope) {
            col.style.display = "none";
        } else {
            col.style.display = "block";
        }

        const badgeText = getLocalizedText(evt.badge, lang);
        const locText = getLocalizedText(evt.location, lang);
        const titleText = getLocalizedText(evt.title, lang);
        const descText = getLocalizedText(evt.description, lang);
        const timeText = getLocalizedText(evt.time, lang);
        const popupTitle = getLocalizedText(evt.popupTitle, lang, titleText);
        const popupCat = getLocalizedText(evt.popupCategory, lang, badgeText);
        const popupDesc = getLocalizedText(evt.popupDescription, lang, descText);

        const borderClass = evt.borderClass || "border-success";
        const badgeClass = evt.badgeClass || "bg-success";
        const timeTextClass = evt.timeTextClass || "text-success";
        const titleStyleAttr = evt.titleStyle ? `style="${escapeAttr(evt.titleStyle)}"` : "";
        const showDetails = evt.showDetailsBtn !== false;

        col.innerHTML = `
            <div class="card h-100 nature-card border-start ${escapeAttr(borderClass)} border-4 universal-popup-trigger"
                 style="cursor: pointer;"
                 data-img="${escapeAttr(evt.image || '')}"
                 data-name="${escapeAttr(popupTitle)}"
                 data-cat="${escapeAttr(popupCat)}"
                 data-desc="${escapeAttr(popupDesc)}">
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge ${escapeAttr(badgeClass)}">${badgeText}</span>
                            <small class="text-muted fw-bold">${locText}</small>
                        </div>
                        <h5 class="fw-bold card-title" ${titleStyleAttr}>${titleText}</h5>
                        <p class="text-secondary card-text small">${descText}</p>
                    </div>
                    <div>
                        <hr class="text-muted">
                        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <span class="${escapeAttr(timeTextClass)} small fw-bold"><i class="fa-regular fa-clock me-1"></i><span>${timeText}</span></span>
                            ${showDetails ? `<button type="button" class="btn btn-warning btn-sm fw-bold px-3">${detailsBtnLabel}</button>` : ""}
                        </div>
                    </div>
                </div>
            </div>
        `;
        grid.appendChild(col);
    });
}

// 2. Dynamic News Renderer (Controlled by order & visible flags in data/json/news.json)
function injectNewsFramework(lang) {
    const deck = document.getElementById("news-cards-injector-deck");
    if (!deck) return;
    deck.innerHTML = "";

    const d = dictionary[lang] || dictionary["English"] || {};
    const readMoreText = d.readFullChronicle || (lang === "Kannada" ? "ಪೂರ್ಣ ಲೇಖನ ಓದಿ" : "Read Full Chronicle");

    const fallbackImages = [
        "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=600&q=80",
        "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=600&q=80",
        "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=600&q=80"
    ];

    const activeNews = newsDatabase
        .filter(item => item.visible !== false)
        .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

    activeNews.forEach((newsItem, index) => {
        const col = document.createElement("div");
        col.className = "col-md-4";

        const imgUrl = newsItem.image || fallbackImages[index % fallbackImages.length];
        const categoryText = getLocalizedText(newsItem.category, lang);
        const dateText = getLocalizedText(newsItem.date, lang);
        const titleText = getLocalizedText(newsItem.title, lang);
        const summaryText = getLocalizedText(newsItem.summary, lang);

        col.innerHTML = `
            <div class="card h-100 nature-card shadow-sm">
                <div class="news-thumb-frame">
                    <span class="news-category-badge">${categoryText}</span>
                    <img src="${escapeAttr(imgUrl)}" alt="News Image Thumbnail">
                </div>
                <div class="card-body d-flex flex-column justify-content-between p-3">
                    <div>
                        <small class="text-success fw-bold d-block mb-1"><i class="fa-regular fa-calendar me-1"></i> ${dateText}</small>
                        <h5 class="fw-bold card-title text-dark lh-sm text-clamp mb-2" style="font-size:1.1rem; min-height:44px;">${titleText}</h5>
                        <p class="text-secondary small mb-3">${summaryText}</p>
                    </div>
                    <button class="btn btn-outline-success btn-sm w-100 fw-semibold mt-2" onclick="launchNewsReaderModal('${escapeAttr(newsItem.id)}', '${escapeAttr(imgUrl)}')">
                        <i class="fa-solid fa-book-open me-1"></i> ${readMoreText}
                    </button>
                </div>
            </div>
        `;
        deck.appendChild(col);
    });
}

// 3. Dynamic Well-Wishers Renderer (Carousel + Cards controlled by order & visible in data/json/wellwishers.json)
function injectWellWishersFramework(lang) {
    const indicatorsContainer = document.getElementById("ww-carousel-indicators");
    const innerContainer = document.getElementById("ww-carousel-inner");
    const listContainer = document.getElementById("wellwishers-list-engine");

    // Render Well-Wishers Top Carousel
    if (indicatorsContainer && innerContainer) {
        indicatorsContainer.innerHTML = "";
        innerContainer.innerHTML = "";

        const activeSlides = (wellwishersData.slides || [])
            .filter(s => s.visible !== false)
            .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

        activeSlides.forEach((slide, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("data-bs-target", "#wellwisherCarousel");
            btn.setAttribute("data-bs-slide-to", String(idx));
            btn.setAttribute("aria-label", `Slide ${idx + 1}`);
            if (idx === 0) {
                btn.className = "active";
                btn.setAttribute("aria-current", "true");
            }
            indicatorsContainer.appendChild(btn);

            const slideDiv = document.createElement("div");
            slideDiv.className = `carousel-item wellwisher-sliding-frame${idx === 0 ? " active" : ""}`;
            const titleText = getLocalizedText(slide.title, lang);
            const descText = getLocalizedText(slide.description, lang);
            const iconHtml = slide.iconClass ? `<i class="${escapeAttr(slide.iconClass)} me-2"></i>` : "";

            slideDiv.innerHTML = `
                <img src="${escapeAttr(slide.image || '')}" alt="${escapeAttr(titleText)}">
                <div class="carousel-caption d-none d-md-block bg-dark bg-opacity-75 rounded p-4 border border-secondary border-opacity-20 shadow">
                    <h4 class="fw-bold text-warning mb-2">${iconHtml}${titleText}</h4>
                    <p class="mb-0">${descText}</p>
                </div>
            `;
            innerContainer.appendChild(slideDiv);
        });
    }

    // Render Well-Wishers Portfolio Rows
    if (listContainer) {
        listContainer.innerHTML = "";

        const activeItems = (wellwishersData.items || [])
            .filter(item => item.visible !== false)
            .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

        activeItems.forEach(item => {
            const nameText = getLocalizedText(item.name, lang);
            const descText = getLocalizedText(item.description, lang);
            const popupDescText = getLocalizedText(item.popupDescription, lang, descText);
            const catText = getLocalizedText(item.category, lang);
            const btnLabel = getLocalizedText(item.buttonLabel, lang, lang === "Kannada" ? "ವಿವರಗಳು" : "Details");

            const rowDiv = document.createElement("div");
            rowDiv.className = "sponsor-premium-row";
            rowDiv.style.backgroundImage = `url('${item.bgImage || ""}')`;

            let actionElementHtml = "";
            if (item.actionType === "link" && item.portalUrl) {
                actionElementHtml = `<a href="${escapeAttr(item.portalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-warning fw-bold px-4">${btnLabel}</a>`;
            } else {
                const modalImg = item.popupImage || item.bgImage || item.avatarImage || "";
                actionElementHtml = `
                    <button type="button"
                            class="btn btn-warning fw-bold px-4 ww-details-popup-btn universal-popup-trigger"
                            data-img="${escapeAttr(modalImg)}"
                            data-name="${escapeAttr(nameText)}"
                            data-cat="${escapeAttr(catText)}"
                            data-desc="${escapeAttr(popupDescText)}">${btnLabel}</button>
                `;
            }

            rowDiv.innerHTML = `
                <div class="sponsor-row-overlay d-flex align-items-center">
                    <div class="sponsor-forehead-content d-flex align-items-center w-100 justify-content-between flex-wrap gap-3">
                        <div class="d-flex align-items-center gap-3">
                            <div class="sponsor-avatar-frame">
                                <img src="${escapeAttr(item.avatarImage || '')}" alt="${escapeAttr(nameText)}">
                            </div>
                            <div>
                                <h4 class="fw-bold text-white mb-1">${nameText}</h4>
                                <p class="mb-0 text-white-50 small">${descText}</p>
                            </div>
                        </div>
                        ${actionElementHtml}
                    </div>
                </div>
            `;
            listContainer.appendChild(rowDiv);
        });
    }
}

// 4. Dynamic Gallery Renderer (Top Carousel + Grid controlled by order & visible in data/json/gallery.json)
function injectGalleryFramework(lang) {
    const carouselInner = document.getElementById("gallery-carousel-inner");
    const gridContainer = document.getElementById("gallery-grid-engine");

    if (carouselInner) {
        carouselInner.innerHTML = "";
        const activeSlides = (galleryData.slides || [])
            .filter(s => s.visible !== false)
            .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

        activeSlides.forEach((slide, idx) => {
            const slideDiv = document.createElement("div");
            slideDiv.className = `carousel-item gallery-sliding-frame${idx === 0 ? " active" : ""}`;
            slideDiv.innerHTML = `<img src="${escapeAttr(slide.image || '')}" alt="${escapeAttr(slide.alt || 'Gallery Slide')}">`;
            carouselInner.appendChild(slideDiv);
        });
    }

    if (gridContainer) {
        gridContainer.innerHTML = "";
        const activeItems = (galleryData.items || [])
            .filter(item => item.visible !== false)
            .sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));

        activeItems.forEach(item => {
            const catText = getLocalizedText(item.category, lang);
            const titleText = getLocalizedText(item.title, lang);
            const shortDescText = getLocalizedText(item.shortDescription, lang);
            const popupDescText = getLocalizedText(item.popupDescription, lang, shortDescText);
            const thumbUrl = item.thumbImage || item.popupImage || "";
            const popupUrl = item.popupImage || item.thumbImage || "";

            const col = document.createElement("div");
            col.className = "col-md-6 col-lg-4";
            col.innerHTML = `
                <div class="card h-100 nature-card gallery-clickable-node universal-popup-trigger"
                     data-img="${escapeAttr(popupUrl)}"
                     data-name="${escapeAttr(titleText)}"
                     data-cat="${escapeAttr(catText)}"
                     data-desc="${escapeAttr(popupDescText)}">
                    <img src="${escapeAttr(thumbUrl)}" class="card-img-top limelight-thumb" alt="${escapeAttr(titleText)}">
                    <div class="card-body">
                        <span class="badge bg-success mb-2">${catText}</span>
                        <h5 class="fw-bold text-dark mb-1">${titleText}</h5>
                        <p class="text-muted small mb-0">${shortDescText}</p>
                    </div>
                </div>
            `;
            gridContainer.appendChild(col);
        });
    }
}

// News Modal System Launch Management
function launchNewsReaderModal(id, imageUrl) {
    const item = newsDatabase.find(n => n.id === id);
    const lang = getCurrentLang();
    if (!item) return;

    document.getElementById("popup-large-image").src = imageUrl || item.image || "";
    document.getElementById("popup-category-label").textContent = getLocalizedText(item.category, lang);
    document.getElementById("popup-publish-date").innerHTML = `<i class="fa-regular fa-calendar me-1"></i> ${getLocalizedText(item.date, lang)}`;
    document.getElementById("popup-brief-desc").textContent = getLocalizedText(item.title, lang);
    document.getElementById("popup-detailed-desc").textContent = getLocalizedText(item.detail, lang);

    const modalTarget = bootstrap.Modal.getOrCreateInstance(document.getElementById("newsReaderPopupWindow"));
    modalTarget.show();
}

// Hero Explanation Bar Text State Controller
function updateSliderPanel(activeIndex = 0) {
    const titleNode = document.getElementById("slider-panel-title");
    const textNode = document.getElementById("slider-panel-text");
    const lang = getCurrentLang();
    const d = dictionary[lang] || dictionary["English"] || {};
    const currentSet = d.sliderCaptions || [
        { title: "Kabbinale Landscape View", desc: "A mesmerizing view of wild evergreen valleys surrounding the village." },
        { title: "Forest Deep Canopy", desc: "Immense woods guarding natural biological systems and medicinal species flora." },
        { title: "Therapeutic Plant Environments", desc: "Pristine streams providing hydration to pure traditional Ayurvedic herb collections." }
    ];

    if (titleNode && textNode && currentSet[activeIndex]) {
        titleNode.textContent = currentSet[activeIndex].title;
        textNode.textContent = currentSet[activeIndex].desc;
    }
}

// Localized UI Mapper execution core loop
function triggerLocalizationMapping(lang) {
    const data = dictionary[lang];
    if (!data) return;

    document.documentElement.lang = lang === "Kannada" ? "kn" : "en";
    document.getElementById("global-ticker-text").innerHTML = data.tickerHTML;
    document.getElementById("brand-title").textContent = data.brandTitle;
    document.getElementById("brand-subtext").textContent = data.subtext;

    // Primary Navigation Menu Tabs
    document.getElementById("m-home").textContent = data.mHome;
    document.getElementById("m-about").textContent = data.mAbout;
    document.getElementById("m-events").textContent = data.mEvents;
    document.getElementById("m-news").textContent = data.mNews;
    //document.getElementById("m-limelight").textContent = (data.mLimelight != null || data.mLimelight != undefined)?data.mLimelight:'' ;
    //document.getElementById("m-community").textContent = (data.mCommunity != null || data.mCommunity != undefined)?data.mCommunity:'' ;
    //document.getElementById("m-wellwishers").textContent =  (data.mWellwishers != null || data.mWellwishers != undefined)?data.mWellwishers:'' ;
    document.getElementById("m-gallery").textContent = data.mGallery;
    document.getElementById("m-contact").textContent = data.mContact;
    //document.getElementById("m-sponsors").textContent = data.mSponsors;

    // Home Section
    document.getElementById("lbl-stat-houses").textContent = data.statHouses;
    document.getElementById("lbl-stat-population").textContent = data.statPopulation;
    document.getElementById("lbl-stat-nature").textContent = data.statNature;
    document.getElementById("lbl-welcome-title").textContent = data.welcomeTitle;
    document.getElementById("lbl-welcome-p1").textContent = data.welcomeP1;
    document.getElementById("lbl-welcome-p2").textContent = data.welcomeP2;

    // About & Sub-Tabs Section
    document.getElementById("lbl-about-main-header").textContent = data.aboutMainHeader;
    document.getElementById("lbl-about-main-subheader").textContent = data.aboutMainSubheader;
    document.getElementById("lbl-subtab-kabbinale").textContent = data.subtabKabbinale;
    document.getElementById("lbl-subtab-temples").textContent = data.subtabTemples;
    document.getElementById("lbl-subtab-history").textContent = data.subtabHistory;
    document.getElementById("lbl-subtab-agriculture").textContent = data.subtabAgriculture;
    document.getElementById("lbl-subtab-ayurvedic").textContent = data.subtabAyurvedic;
    document.getElementById("lbl-kab-badge").textContent = data.kabBadge;
    document.getElementById("lbl-kab-title").textContent = data.kabTitle;
    document.getElementById("lbl-kab-p1").textContent = data.kabP1;
    document.getElementById("lbl-kab-p2").textContent = data.kabP2;
    document.getElementById("lbl-kab-p3").textContent = data.kabP3;
    document.getElementById("lbl-kab-img1-cap").innerHTML = data.kabImg1Cap;
    document.getElementById("lbl-kab-img2-cap").innerHTML = data.kabImg2Cap;
    document.getElementById("lbl-kab-fact1-t").textContent = data.kabFact1T;
    document.getElementById("lbl-kab-fact1-v").textContent = data.kabFact1V;
    document.getElementById("lbl-kab-fact2-t").textContent = data.kabFact2T;
    document.getElementById("lbl-kab-fact2-v").textContent = data.kabFact2V;
    document.getElementById("lbl-kab-fact3-t").textContent = data.kabFact3T;
    document.getElementById("lbl-kab-fact3-v").textContent = data.kabFact3V;
    document.getElementById("lbl-kab-fact4-t").textContent = data.kabFact4T;
    document.getElementById("lbl-kab-fact4-v").textContent = data.kabFact4V;
    document.getElementById("lbl-hist-badge").textContent = data.histBadge;
    document.getElementById("lbl-hist-title").textContent = data.histTitle;
    document.getElementById("lbl-hist-p1").textContent = data.histP1;
    document.getElementById("lbl-hist-p2").textContent = data.histP2;
    document.getElementById("lbl-hist-li1").textContent = data.histLi1;
    document.getElementById("lbl-hist-li2").textContent = data.histLi2;
    document.getElementById("lbl-hist-li3").textContent = data.histLi3;
    document.getElementById("lbl-agri-badge").textContent = data.agriBadge;
    document.getElementById("lbl-agri-title").textContent = data.agriTitle;
    document.getElementById("lbl-agri-p1").textContent = data.agriP1;
    document.getElementById("lbl-agri-c1-t").innerHTML = data.agriC1T;
    document.getElementById("lbl-agri-c1-d").textContent = data.agriC1D;
    document.getElementById("lbl-agri-c2-t").innerHTML = data.agriC2T;
    document.getElementById("lbl-agri-c2-d").textContent = data.agriC2D;
    document.getElementById("lbl-agri-c3-t").innerHTML = data.agriC3T;
    document.getElementById("lbl-agri-c3-d").textContent = data.agriC3D;
    document.getElementById("lbl-agri-c4-t").innerHTML = data.agriC4T;
    document.getElementById("lbl-agri-c4-d").textContent = data.agriC4D;
    document.getElementById("lbl-ayur-badge").textContent = data.ayurBadge;
    document.getElementById("lbl-ayur-title").textContent = data.ayurTitle;
    document.getElementById("lbl-ayur-p1").textContent = data.ayurP1;
    document.getElementById("lbl-ayur-p2").textContent = data.ayurP2;
    document.getElementById("lbl-ayur-note").innerHTML = data.ayurNote;

    // Temples Section
    document.getElementById("lbl-about-header").textContent = data.aboutHeader;
    document.getElementById("lbl-about-subheader").textContent = data.aboutSubheader;
    document.getElementById("t-btn-t1").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn1}`;
    document.getElementById("t-btn-t2").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn2}`;
    document.getElementById("t-btn-t3").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn3}`;
    document.getElementById("t-btn-t4").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn4}`;
    document.getElementById("t-btn-t5").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn5}`;
    document.getElementById("t-btn-t6").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn6}`;
    document.getElementById("t-btn-t7").innerHTML = `<i class="fa-solid fa-gopuram me-2"></i>${data.tBtn7}`;
    document.getElementById("t-title-t1").textContent = data.tTitle1;
    document.getElementById("t-desc-t1").textContent = data.tDesc1;
    document.getElementById("t-desc-t1-sub1").textContent = data.tDesc1;
    document.getElementById("t-desc-t1-sub2").textContent = data.tDesc1;
    document.getElementById("t-title-t2").textContent = data.tTitle2;
    document.getElementById("t-desc-t2").textContent = data.tDesc2;
    document.getElementById("t-title-t3").textContent = data.tTitle3;
    document.getElementById("t-desc-t3").textContent = data.tDesc3;
    document.getElementById("t-title-t4").textContent = data.tTitle4;
    document.getElementById("t-desc-t4").textContent = data.tDesc4;
    document.getElementById("t-title-t5").textContent = data.tTitle5;
    document.getElementById("t-desc-t5").textContent = data.tDesc5;
    document.getElementById("t-title-t6").textContent = data.tTitle6;
    document.getElementById("t-desc-t6").textContent = data.tDesc6;
    document.getElementById("t-title-t7").textContent = data.tTitle7;
    document.getElementById("t-desc-t7").textContent = data.tDesc7;

    // Events Header & Filters
    document.getElementById("lbl-events-header").textContent = data.eventsHeader;
    document.getElementById("lbl-events-subheader").textContent = data.eventsSubheader;
    document.getElementById("btn-f-all").textContent = data.btnFAll;
    document.getElementById("btn-f-t1").textContent = data.btnFT1;
    document.getElementById("btn-f-t2").textContent = data.btnFT2;
    document.getElementById("btn-f-t3").textContent = data.btnFT3;
    document.getElementById("btn-f-t7").textContent = data.btnFT7;
    document.getElementById("btn-f-village").textContent = data.btnFVillage;

    // News Section
    document.getElementById("lbl-news-header").textContent = data.newsHeader;
    document.getElementById("lbl-news-subheader").textContent = data.newsSubheader;
    document.getElementById("popup-close-trigger-btn").textContent = data.newsCloseBtn;

    // Limelight Section
    document.getElementById("lbl-limelight-header").textContent = data.limelightHeader;
    document.getElementById("lbl-limelight-subheader").textContent = data.limelightSubheader;
    document.getElementById("lime-cat-0").textContent = data.limeCat0;
    document.getElementById("lime-title-0").textContent = data.limeTitle0;
    document.getElementById("lime-meta-0").innerHTML = data.limeMeta0;
    document.getElementById("lime-desc-0").textContent = data.limeDesc0;
    document.getElementById("lime-more-0").innerHTML = data.limeMore0;
    document.getElementById("lime-cat-1").textContent = data.limeCat1;
    document.getElementById("lime-title-1").textContent = data.limeTitle1;
    document.getElementById("lime-meta-1").innerHTML = data.limeMeta1;
    document.getElementById("lime-desc-1").textContent = data.limeDesc1;
    document.getElementById("limelight-popup-close-btn").textContent = data.limePopupClose;

    // Community Section
    document.getElementById("lbl-community-header").textContent = data.communityHeader;
    document.getElementById("lbl-community-subheader").textContent = data.communitySubheader;
    document.getElementById("comm-tab-1").innerHTML = `<i class="fa-solid fa-users-viewfinder me-2"></i>${data.commTab1}`;
    document.getElementById("comm-tab-2").innerHTML = `<i class="fa-solid fa-wheat-awn me-2"></i>${data.commTab2}`;
    document.getElementById("comm1-title").textContent = data.comm1Title;
    document.getElementById("comm1-post1-title").textContent = data.comm1Post1Title;
    document.getElementById("comm1-post1-desc").textContent = data.comm1Post1Desc;
    document.getElementById("comm1-post1-time").innerHTML = data.comm1Post1Time;
    document.getElementById("comm2-title").textContent = data.comm2Title;
    document.getElementById("comm2-post1-title").textContent = data.comm2Post1Title;
    document.getElementById("comm2-post1-desc").textContent = data.comm2Post1Desc;
    document.getElementById("comm2-post1-time").innerHTML = data.comm2Post1Time;

    // Well-Wishers Headers & Patron CTA
    document.getElementById("lbl-ww-header").textContent = data.wwHeader;
    document.getElementById("lbl-ww-subheader").textContent = data.wwSubheader;
    document.getElementById("ww-patron-title").textContent = data.patronTitle;
    document.getElementById("ww-patron-desc").textContent = data.patronDesc;
    document.getElementById("ww-patron-btn").textContent = data.patronBtn;

    // Gallery Headers
    document.getElementById("lbl-gallery-header").textContent = data.galleryHeader;
    document.getElementById("lbl-gallery-subheader").textContent = data.gallerySubheader;

    // Contact Section
    document.getElementById("lbl-contact-header").textContent = data.contactHeader;
    document.getElementById("lbl-contact-subheader").textContent = data.contactSubheader;
    document.getElementById("lbl-contact-g1-title").textContent = data.contactG1Title;
    document.getElementById("lbl-contact-g1-p").textContent = data.contactG1P;
    document.getElementById("lbl-contact-email-tag").innerHTML = `<i class="fa-solid fa-envelope text-success me-2"></i> ${data.contactEmailTag}`;
    document.getElementById("lbl-contact-phone-tag").innerHTML = `<i class="fa-solid fa-phone me-2 text-success"></i> ${data.contactPhoneTag}`;
    document.getElementById("lbl-contact-loc-tag").innerHTML = `<i class="fa-solid fa-location-dot text-success me-2"></i> ${data.contactLocTag}`;
    document.getElementById("lbl-contact-loc-val").textContent = data.contactLocVal;
    document.getElementById("lbl-contact-g2-title").textContent = data.contactG2Title;

    // Sponsors Section & Patron Modal
    document.getElementById("lbl-sponsors-header").textContent = data.sponsorsHeader;
    document.getElementById("lbl-sponsors-subheader").textContent = data.sponsorsSubheader;
    document.getElementById("spon-patron-title").textContent = data.patronTitle;
    document.getElementById("spon-patron-desc").textContent = data.patronDesc;
    document.getElementById("spon-patron-btn").textContent = data.patronBtn;
    document.getElementById("becomePatronModalLabel").textContent = data.patronModalTitle;
    document.getElementById("patron-modal-sub").textContent = data.patronModalSub;
    document.getElementById("patron-modal-intro").textContent = data.patronModalIntro;
    document.getElementById("patron-bank-title").innerHTML = data.patronBankTitle;
    document.getElementById("patron-desk-title").innerHTML = data.patronDeskTitle;
    document.getElementById("patron-upi-title").innerHTML = data.patronUpiTitle;
    document.getElementById("patron-upi-sub").textContent = data.patronUpiSub;
    document.getElementById("patron-upi-note").textContent = data.patronUpiNote;
    document.getElementById("patron-modal-sec").innerHTML = data.patronModalSec;
    document.getElementById("patron-modal-close").textContent = data.patronModalClose;

    if (data.sponsors) {
        document.getElementById("spon-name-1").textContent = data.sponsors.name1;
        document.getElementById("spon-loc-1").textContent = data.sponsors.loc1;
        document.getElementById("spon-badge-1").innerHTML = `<i class="fa-solid fa-crown me-1"></i> ${data.sponsors.badge1}`;

        document.getElementById("spon-name-2").textContent = data.sponsors.name2;
        document.getElementById("spon-loc-2").textContent = data.sponsors.loc2;
        document.getElementById("spon-badge-2").innerHTML = `<i class="fa-solid fa-users me-1"></i> ${data.sponsors.badge2}`;

        document.getElementById("spon-name-3").textContent = data.sponsors.name3;
        document.getElementById("spon-loc-3").textContent = data.sponsors.loc3;
        document.getElementById("spon-badge-3").innerHTML = `<i class="fa-solid fa-leaf me-1"></i> ${data.sponsors.badge3}`;
    }

    if (data.contacts) {
        document.getElementById("c-t1").textContent = data.contacts.ct1;
        document.getElementById("c-t2").textContent = data.contacts.ct2;
        document.getElementById("c-t3").textContent = data.contacts.ct3;
        document.getElementById("c-t7").textContent = data.contacts.ct7;
        document.getElementById("c-t4").textContent = data.contacts.ct4;
    }

    // Footer Translation Mapping & Legal Links (REQUIREMENTS#20261202P1621.2 & 1621.3)
    document.getElementById("foot-brand-title").innerHTML = data.footBrandTitle;
    document.getElementById("foot-desc").textContent = data.footDesc;
    document.getElementById("foot-links-title").textContent = data.footLinksTitle;
    document.getElementById("f-link-home").textContent = data.fLinkHome;
    document.getElementById("f-link-about").textContent = data.fLinkAbout;
    document.getElementById("f-link-events").textContent = data.fLinkEvents;
    document.getElementById("f-link-news").textContent = data.fLinkNews;
    document.getElementById("f-link-limelight").textContent = data.fLinkLimelight;
    document.getElementById("f-link-community").textContent = data.fLinkCommunity;
    document.getElementById("f-link-wellwishers").textContent = data.fLinkWellwishers;
    document.getElementById("f-link-gallery").textContent = data.fLinkGallery;
    document.getElementById("f-link-contact").textContent = data.fLinkContact;
    document.getElementById("foot-loc-title").textContent = data.footLocTitle;
    document.getElementById("foot-loc-text").innerHTML = data.footLocText;
    document.getElementById("foot-tagline").textContent = data.footTagline;

    if (document.getElementById("f-link-terms")) {
        document.getElementById("f-link-terms").textContent = data.footTermsLink;
    }
    if (document.getElementById("f-link-disclaimer")) {
        document.getElementById("f-link-disclaimer").textContent = data.footDisclaimerLink;
    }
    if (document.getElementById("termsPolicyModalLabel")) {
        document.getElementById("termsPolicyModalLabel").textContent = data.termsModalTitle;
        document.getElementById("terms-modal-sub").textContent = data.termsModalSub;
        document.getElementById("terms-modal-close").textContent = data.legalCloseBtn;
    }
    if (document.getElementById("contactsDisclaimerModalLabel")) {
        document.getElementById("contactsDisclaimerModalLabel").textContent = data.disclaimerModalTitle;
        document.getElementById("disclaimer-modal-sub").textContent = data.disclaimerModalSub;
        document.getElementById("disclaimer-modal-close").textContent = data.legalCloseBtn;
    }

    // Re-render JSON-backed sections in active language
    renderAllDynamicSections(lang);
    updateSliderPanel();
}

// Universal Delegated Popup Engine (Events, Gallery, Well-Wishers, and any card/button with data-* attributes)
document.addEventListener("click", function (e) {
    const trigger = e.target.closest(".universal-popup-trigger, .gallery-clickable-node, .ww-details-popup-btn");
    if (!trigger) return;

    if (trigger.tagName === "A") e.preventDefault();

    const lang = getCurrentLang();
    const isKannada = (lang === "Kannada");

    const popupImg = document.getElementById("shower-large-image");
    const popupCat = document.getElementById("shower-category");
    const popupName = document.getElementById("shower-name");
    const popupDesc = document.getElementById("shower-description");

    const imgSrc = (isKannada && trigger.dataset.imgKn) ? trigger.dataset.imgKn : trigger.getAttribute("data-img");
    const category = (isKannada && trigger.dataset.catKn) ? trigger.dataset.catKn : trigger.getAttribute("data-cat");
    const title = (isKannada && trigger.dataset.nameKn) ? trigger.dataset.nameKn : trigger.getAttribute("data-name");
    const description = (isKannada && trigger.dataset.descKn) ? trigger.dataset.descKn : trigger.getAttribute("data-desc");

    if (imgSrc) {
        popupImg.src = imgSrc;
        popupImg.style.display = "block";
    } else {
        popupImg.src = "";
        popupImg.style.display = "none";
    }

    popupCat.textContent = category || "";
    popupCat.style.display = category ? "inline-block" : "none";
    popupName.textContent = title || "";
    popupDesc.textContent = description || "";

    const photoModal = bootstrap.Modal.getOrCreateInstance(document.getElementById("photoShowerPopupWindow"));
    photoModal.show();
});

// Boot Application
document.addEventListener("DOMContentLoaded", () => {
    const yearNode = document.getElementById("foot-copy-year");
    if (yearNode) {
        yearNode.textContent = new Date().getFullYear();
    }

    // Limelight Modal Trigger Engine
    document.querySelectorAll(".btn-limelight-popup").forEach(btn => {
        btn.addEventListener("click", function (e) {
            e.preventDefault();
            const index = this.getAttribute("data-index");
            const data = limelightData[index];
            const lang = getCurrentLang();
            if (data) {
                const pubLabel = lang === "Kannada" ? "ಪ್ರಕಟಣೆ:" : "Published:";
                const belLabel = lang === "Kannada" ? "ವಿಭಾಗ:" : "Belongs to:";
                document.getElementById("limelight-popup-large-image").src = data.largeImg;
                document.getElementById("limelight-popup-category").textContent = data.category[lang];
                document.getElementById("limelight-popup-date").innerHTML = `<i class="fa-regular fa-calendar me-1"></i> ${pubLabel} ${data.date} (${belLabel} ${data.belongs[lang]})`;
                document.getElementById("limelight-popup-brief").innerHTML = `<b>${data.briefDesc[lang]}</b>`;
                document.getElementById("limelight-popup-detailed").textContent = data.detailedDesc[lang];

                const limelightModal = bootstrap.Modal.getOrCreateInstance(document.getElementById("limelightDetailedPopupWindow"));
                limelightModal.show();
            }
        });
    });

    // View Navigation Router Manager Context
    const navigationLinks = document.querySelectorAll("[data-target-view]");
    const viewSections = document.querySelectorAll(".app-view-section");

    function switchActiveView(targetViewId) {
        viewSections.forEach(section => {
            section.classList.remove("view-active");
            if (section.id === `view-${targetViewId}`) {
                section.classList.add("view-active");
            }
        });

        navigationLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("data-target-view") === targetViewId && link.classList.contains("nav-link")) {
                link.classList.add("active");
            }
        });

        const navbarCollapse = document.getElementById("kabbinaleNavbarMenu");
        if (navbarCollapse && navbarCollapse.classList.contains("show")) {
            const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
            if (bsCollapse) bsCollapse.hide();
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    navigationLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const destination = link.getAttribute("data-target-view");
            switchActiveView(destination);
        });
    });

    // Multi-Lingual Switchboard Activation Trigger
    const langSelector = document.getElementById("localization-trigger-node");
    if (langSelector) {
        langSelector.addEventListener("change", (e) => {
            triggerLocalizationMapping(e.target.value);
        });
    }

    // Filtering Mechanics Engine for Events Grid Layout
    const filterButtons = document.querySelectorAll(".filter-node-action");
    filterButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            filterButtons.forEach(b => b.classList.remove("btn-success", "active-filter"));
            filterButtons.forEach(b => b.classList.add("btn-outline-success"));

            btn.classList.remove("btn-outline-success");
            btn.classList.add("btn-success", "active-filter");

            activeEventFilterScope = btn.getAttribute("data-filter-scope") || "all";
            const eventCards = document.querySelectorAll(".targeted-event-card");
            eventCards.forEach(card => {
                if (activeEventFilterScope === "all" || card.getAttribute("data-origin") === activeEventFilterScope) {
                    card.style.display = "block";
                } else {
                    card.style.display = "none";
                }
            });
        });
    });

    // Connect Interactive Live Slider to Information Bar contextually
    const carouselNode = document.getElementById("homeCarouselIndicators");
    if (carouselNode) {
        carouselNode.addEventListener("slide.bs.carousel", (event) => {
            updateSliderPanel(event.to);
        });
    }

    // Load external JSON files & initialize UI
    initializePortalData();
});
