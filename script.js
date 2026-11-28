const APIEndPoint = "https://ja.wikipedia.org/w/api.php";
const lineCacheKey = "wikipediaGachaLines_v2";
const stationCacheKey = "wikipediaGachaStations_v3";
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
    "九州地方の鉄道路線",
    "かつて存在した日本の路面電車路線",
    "大阪市電の路線",
    "京都市電の路線",
    "神戸市電の路線",
    "仙台市電",
    "名古屋市電の路線",
    "東京都電の路線 (廃止)"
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

let stationCategoryNames = prefectureNames.map(prefecture => `${prefecture}の鉄道駅`);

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
    cacheKey: stationCacheKey,
    includeSubcategories: true
};

async function fetchCategoryTreePages(categories) {
    const pageMap = new Map();
    const visitedCategories = new Set(categories.map(category => `Category:${category}`));
    const queue = [...visitedCategories];
    let nextIndex = 0;
    const workers = Array.from({ length: 5 }, async () => {
        while (nextIndex < queue.length) {
            const category = queue[nextIndex++];
            try {
                const members = [];
                let continuation = {};
                do {
                    const params = new URLSearchParams({
                        action: "query",
                        list: "categorymembers",
                        cmtitle: category,
                        cmtype: "page|subcat",
                        cmlimit: "max",
                        format: "json",
                        formatversion: "2",
                        origin: "*"
                    });
                    for (const [key, value] of Object.entries(continuation)) {
                        params.set(key, value);
                    }
                    const response = await fetch(`${APIEndPoint}?${params}`);
                    if (!response.ok) throw new Error("Wikipedia API request failed");
                    const data = await response.json();
                    if (data.error) throw new Error(data.error.info);
                    members.push(...(data.query?.categorymembers ?? []));
                    continuation = data.continue ?? {};
                } while (Object.keys(continuation).length > 0);
                for (const member of members) {
                    if (member.ns === 0 && !pageMap.has(member.pageid)) {
                        pageMap.set(member.pageid, { pageid: member.pageid, title: member.title });
                    } else if (member.ns === 14 && !visitedCategories.has(member.title)) {
                        visitedCategories.add(member.title);
                        queue.push(member.title);
                    }
                }
            } catch (error) {
                console.error(`カテゴリ取得失敗: ${category}`, error);
            }
        }
    });
    await Promise.all(workers);
    return [...pageMap.values()];
}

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

async function loadCategoryPages(categories, cacheKey, includeSubcategories = false) {
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        const cacheAge = cached ? Date.now() - cached.timestamp : Infinity;
        if (cached && cacheAge >= 0 && cacheAge < cacheDuration && Array.isArray(cached.pages)) {
            return cached.pages;
        }
    } catch (error) {}

    let pages;

    if (includeSubcategories) {
        pages = await fetchCategoryTreePages(categories);
    } else {
        const results = await Promise.allSettled(categories.map(category => fetchCategoryPages(category)));
        const pageMap = new Map();
        for (const result of results) {
            if (result.status !== "fulfilled") continue;
            for (const page of result.value) {
                if (page.ns === 0 && !pageMap.has(page.pageid)) {
                    pageMap.set(page.pageid, { pageid: page.pageid, title: page.title });
                }
            }
        }
        pages = [...pageMap.values()];
    }

    if (pages.length > 0) {
        try {
            localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), pages }));
        } catch (error) {}
    }

    return pages;
}

async function getCategoryPages(state) {
    if (state.pages !== null) {
        return state.pages;
    }

    if (!state.promise) {
        state.promise = loadCategoryPages(state.categories, state.cacheKey, state.includeSubcategories);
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

async function openRandomPage(state) {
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
    event.preventDefault();
    openRandomPage(linePagesState);
});

randomStationsButton.addEventListener("click", event => {
    event.preventDefault();
    openRandomPage(stationPagesState);
});

const urlParams = new URLSearchParams(window.location.search);
const randomType = urlParams.get("type");

if (randomType === "line") {
    openRandomPage(linePagesState);
} else if (randomType === "station") {
    openRandomPage(stationPagesState);
}