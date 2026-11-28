const APIEndPoint = "https://ja.wikipedia.org/w/api.php";
const lineCacheKey = "wikipediaGachaLines";
const stationCacheKey = "wikipediaGachaStations";
const cacheDuration = 24 * 60 * 60 * 1000;

const lineCategoryNames = [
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

const prefectureNames = [
    "北海道",
    "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
    "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
    "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県",
    "岐阜県", "静岡県", "愛知県",
    "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
    "鳥取県", "島根県", "岡山県", "広島県", "山口県",
    "徳島県", "香川県", "愛媛県", "高知県",
    "福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"
];

const stationCategoryNames = prefectureNames.flatMap(prefecture => [
    `${prefecture}の鉄道駅`,
    `${prefecture}の廃駅`
]);

const randomLinesButton = document.getElementById("randomLinesButton");
const randomStationsButton = document.getElementById("randomStationsButton");

const linePagesState = {
    pages: null,
    promise: null,
    categories: lineCategoryNames,
    cacheKey: lineCacheKey
};

const stationPagesState = {
    pages: null,
    promise: null,
    categories: stationCategoryNames,
    cacheKey: stationCacheKey
};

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

async function loadCategoryPages(categories, cacheKey) {
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        const cacheAge = cached ? Date.now() - cached.timestamp : Infinity;

        if (cached && cacheAge >= 0 && cacheAge < cacheDuration && Array.isArray(cached.pages)) {
            return cached.pages;
        }
    } catch (error) {}

    const pageMap = new Map();
    let nextCategoryIndex = 0;

    const workerCount = Math.min(8, categories.length);

    const workers = Array.from({ length: workerCount }, async () => {
        while (nextCategoryIndex < categories.length) {
            const category = categories[nextCategoryIndex++];

            try {
                const members = await fetchCategoryPages(category);

                for (const page of members) {
                    if (page.ns === 0 && !pageMap.has(page.pageid)) {
                        pageMap.set(page.pageid, {
                            pageid: page.pageid,
                            title: page.title
                        });
                    }
                }
            } catch (error) {
                console.error(`カテゴリ取得失敗: ${category}`, error);
            }
        }
    });

    await Promise.all(workers);

    const pages = [...pageMap.values()];

    if (pages.length > 0) {
        try {
            localStorage.setItem(cacheKey, JSON.stringify({
                timestamp: Date.now(),
                pages
            }));
        } catch (error) {}
    }

    return pages;
}

async function getCategoryPages(state) {
    if (state.pages !== null) {
        return state.pages;
    }

    if (!state.promise) {
        state.promise = loadCategoryPages(state.categories, state.cacheKey);
    }

    try {
        const pages = await state.promise;

        if (pages.length === 0) {
            throw new Error("記事が見つかりませんでした。");
        }

        state.pages = pages;
        return pages;
    } catch (error) {
        state.promise = null;
        throw error;
    }
}

async function openRandomPage(event, state) {
    event.preventDefault();

    try {
        const pages = await getCategoryPages(state);
        const selectedPage = pages[Math.floor(Math.random() * pages.length)];

        window.location.assign(
            `https://ja.wikipedia.org/wiki/${encodeURIComponent(selectedPage.title.replace(/ /g, "_"))}`
        );
    } catch (error) {
        console.error(error);
        alert(`エラー: ${error.message}`);
    }
}

randomLinesButton.addEventListener("click", event => {
    openRandomPage(event, linePagesState);
});

randomStationsButton.addEventListener("click", event => {
    openRandomPage(event, stationPagesState);
});