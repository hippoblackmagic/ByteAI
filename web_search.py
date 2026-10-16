from ddgs import DDGS


def search_web(query, max_results=5):
    results = DDGS().text(
        query,
        region="in-en",
        safesearch="moderate",
        max_results=max_results,
    )

    return [
        {
            "title": result.get("title", ""),
            "url": result.get("href", ""),
            "snippet": result.get("body", ""),
        }
        for result in results
    ]


if __name__ == "__main__":
    query = input("Search: ").strip()

    if not query:
        print("No search query provided.")
        raise SystemExit

    try:
        results = search_web(query)

        for i, result in enumerate(results, start=1):
            print(f"\n{i}. {result['title']}")
            print(result["url"])
            print(result["snippet"])

    except Exception as e:
        print("Search error:", e)