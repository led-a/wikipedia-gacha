const APIEndPoint = "https://ja.wikipedia.org/w/api.php";
let articlePages;
let articlePagesPromise;
const lineCacheKey = "wikipediaGachaArticles";
const stationCacheKey = "wikipediaGachaStations";
const cacheDuration = 24 * 60 * 60 * 1000;

let lineCategoryNames = [
    "関東地方の鉄道路線 (廃止)",
    "九州地方の鉄道路線 (廃止)",
    "近畿地方の鉄道路線 (廃止)",
    "四国地方の鉄道路線 (廃止)",
    "中国地方の鉄道路線 (廃止)",
    "中部地方の鉄道路線 (廃止)",
    "東北地方の鉄道路線 (廃止)",
    "北海道の鉄道路線 (廃止)",
    "日本統治時代の南樺太の鉄道路線",
    "日本の未成線",
    "東北地方の鉄道路線",
    "北海道の鉄道路線",
    "関東地方の鉄道路線",
    "中部地方の鉄道路線",
    "近畿地方の鉄道路線",
    "中国地方の鉄道路線",
    "四国地方の鉄道路線",
    "九州地方の鉄道路線"
];

let stationCategoryNames = [
    "関東地方の鉄道路線 (廃止)",
    "九州地方の鉄道路線 (廃止)",
    "近畿地方の鉄道路線 (廃止)",
    "四国地方の鉄道路線 (廃止)",
    "中国地方の鉄道路線 (廃止)",
    "中部地方の鉄道路線 (廃止)",
    "東北地方の鉄道路線 (廃止)",
    "北海道の鉄道路線 (廃止)",
    "日本統治時代の南樺太の鉄道路線",
    "日本の未成線",
    "東北地方の鉄道路線",
    "北海道の鉄道路線",
    "関東地方の鉄道路線",
    "中部地方の鉄道路線",
    "近畿地方の鉄道路線",
    "中国地方の鉄道路線",
    "四国地方の鉄道路線",
    "九州地方の鉄道路線"
];

const randomLinesButton = document.getElementById("randomLinesButton");
const randomStationsButton = document.getElementById("randomStationsButton");

async function fetchCategoryPages(category) {
    const members = [];
    let continuation = {};
    do {
        const params = new URLSearchParams({
            action: "query",
            list: "categorymembers",
            cmtitle: `Category:${category}`,
            cmtype: "page",
            cmnamespace: "0",
            cmlimit: "max",
            format: "json",
            formatversion: "2",
            origin: "*"
        });
        for (const [key, value] of Object.entries(continuation)) {
            params.set(key, value);
        }
        const response = await fetch(`${APIEndPoint}?${params}`);
        if (!response.ok) {
            throw new Error("Wikipedia API request failed");
        }
        const data = await response.json();
        if (data.error) {
            throw new Error(data.error.info);
        }
        members.push(...(data.query?.categorymembers ?? []));
        continuation = data.continue ?? {};
    } while (Object.keys(continuation).length > 0);
    return members;
}

async function loadAllPages() {
    try {
        const cached = JSON.parse(localStorage.getItem(lineCacheKey));
        if (cached && Date.now() - cached.timestamp < cacheDuration && Array.isArray(cached.pages)) {
            return cached.pages;
        }
    } catch (error) {}
    const results = await Promise.allSettled(lineCategoryNames.map(category => fetchCategoryPages(category)));
    const pageMap = new Map();
    for (const result of results) {
        if (result.status !== "fulfilled") continue;
        for (const page of result.value) {
            if (page.ns === 0 && !pageMap.has(page.pageid)) {
                pageMap.set(page.pageid, { pageid: page.pageid, title: page.title });
            }
        }
    }
    const pages = [...pageMap.values()];
    if (pages.length > 0) {
        try {
            localStorage.setItem(lineCacheKey, JSON.stringify({
                timestamp: Date.now(),
                pages
            }));
        } catch (error) {}
    }
    return pages;
}

randomLinesButton.addEventListener("click", async (event) => {
    event.preventDefault();
    try {
        if (!articlePages) {
            if (!articlePagesPromise) {
                articlePagesPromise = loadAllPages();
            }
            articlePages = await articlePagesPromise;
        }
        if (articlePages.length === 0) throw new Error("記事が見つかりませんでした。");
        const selectedPage = articlePages[Math.floor(Math.random() * articlePages.length)];
        window.location.assign(`https://ja.wikipedia.org/wiki/${encodeURIComponent(selectedPage.title.replace(/ /g, "_"))}`);
    } catch (error) {
        console.error(error);
        alert(`エラー: ${error.message}`);
    }
});

randomStationsButton.addEventListener("click", async (event) => {
    event.preventDefault();
    try {
        if (!articlePages) {
            if (!articlePagesPromise) {
                articlePagesPromise = loadAllPages();
            }
            articlePages = await articlePagesPromise;
        }
        if (articlePages.length === 0) throw new Error("記事が見つかりませんでした。");
        const selectedPage = articlePages[Math.floor(Math.random() * articlePages.length)];
        window.location.assign(`https://ja.wikipedia.org/wiki/${encodeURIComponent(selectedPage.title.replace(/ /g, "_"))}`);
    } catch (error) {
        console.error(error);
        alert(`エラー: ${error.message}`);
    }
});