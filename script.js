const APIEndPoint = "https://ja.wikipedia.org/w/api.php";

let categoryNames = [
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

let articlePages;
let previousPageId = null;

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
    const pageMap = new Map();

    for (const category of categoryNames) {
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
            continue;
        }
    }

    return [...pageMap.values()];
}

randomLinesButton.addEventListener("click", async (event) => {
    event.preventDefault();

    randomLinesButton.style.pointerEvents = "none";

    try {
        categoryNames = [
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
        if (articlePages === undefined) {
            articlePages = await loadAllPages();
        }

        if (articlePages.length === 0) {
            throw new Error("記事が見つかりませんでした。");
        }

        const candidates = articlePages.length > 1
            ? articlePages.filter(page => page.pageid !== previousPageId)
            : articlePages;

        const selectedPage = candidates[
            Math.floor(Math.random() * candidates.length)
        ];

        previousPageId = selectedPage.pageid;

        window.location.href =
            `https://ja.wikipedia.org/wiki/${encodeURIComponent(
                selectedPage.title.replace(/ /g, "_")
            )}`;

    } catch (error) {
        console.error(error);
        alert(`エラーが発生しました。\n${error.message}`);
    } finally {
        randomLinesButton.style.pointerEvents = "";
    }
});

randomStationsButton.addEventListener("click", async (event) => {
    event.preventDefault();

    randomStationsButton.style.pointerEvents = "none";

    try {
        categoryNames = [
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
        if (articlePages === undefined) {
            articlePages = await loadAllPages();
        }

        if (articlePages.length === 0) {
            throw new Error("記事が見つかりませんでした。");
        }

        const candidates = articlePages.length > 1
            ? articlePages.filter(page => page.pageid !== previousPageId)
            : articlePages;

        const selectedPage = candidates[
            Math.floor(Math.random() * candidates.length)
        ];

        previousPageId = selectedPage.pageid;

        window.location.href =
            `https://ja.wikipedia.org/wiki/${encodeURIComponent(
                selectedPage.title.replace(/ /g, "_")
            )}`;

    } catch (error) {
        console.error(error);
        alert(`エラーが発生しました。\n${error.message}`);
    } finally {
        randomStationsButton.style.pointerEvents = "";
    }
});