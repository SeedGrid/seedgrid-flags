(function () {
  const data = window.SEEDGRID_DATA || { countries: [], states: [], cities: [], siteUrl: "" };
  const page = document.body.dataset.page;
  const params = new URLSearchParams(window.location.search);

  const normalize = (value) =>
    (value || "")
      .toString()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const countryMap = new Map(data.countries.map((item) => [item.code, item]));
  const statesByCountry = data.states.reduce((acc, item) => {
    if (!acc[item.countryCode]) acc[item.countryCode] = [];
    acc[item.countryCode].push(item);
    return acc;
  }, {});
  const citiesByState = data.cities.reduce((acc, item) => {
    const key = `${item.countryCode}-${item.stateCode}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  function localHref(item, type) {
    if (type === "country") return `./country.html?country=${item.code}`;
    if (type === "state") return `./state.html?country=${item.countryCode}&state=${item.code}`;
    return `./state.html?country=${item.countryCode}&state=${item.stateCode}#${item.slug}`;
  }

  function descriptionFor(item, type) {
    if (type === "country") return `See the flag of ${item.name} and the available states for this country.`;
    if (type === "state") {
      const country = countryMap.get(item.countryCode);
      return `See the flag of ${item.name}${country ? `, ${country.name}` : ""}, and open the available cities.`;
    }
    return `City of ${item.name}.`;
  }

  function urlFor(item, type) {
    const base = (data.siteUrl || "").replace(/\/$/, "");
    const path = (item.svg || "").replace(/^\/+/, "");
    return `${base}/${path}`;
  }

  function createUrlLink(urlText) {
    const link = document.createElement("a");
    link.className = "card-url";
    link.href = urlText;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = urlText;
    link.addEventListener("click", (event) => event.stopPropagation());
    return link;
  }

  function createCard(item, type) {
    const article = document.createElement("a");
    article.className = "flag-card";
    article.href = localHref(item, type);
    if (type === "city") article.id = item.slug;

    const media = document.createElement("div");
    media.className = "flag-media";

    const img = document.createElement("img");
    img.src = item.svg;
    img.alt = `Bandeira de ${item.name}`;
    img.loading = "lazy";
    media.appendChild(img);

    const title = document.createElement("h3");
    title.textContent = item.name;

    const description = document.createElement("p");
    description.textContent = descriptionFor(item, type);

    const url = createUrlLink(urlFor(item, type));

    article.append(media, title, description, url);
    return article;
  }

  function createSummary(item, titleTag, text) {
    const card = document.createElement("article");
    card.className = "summary-card";

    const media = document.createElement("div");
    media.className = "flag-media";

    const img = document.createElement("img");
    img.src = item.svg;
    img.alt = `Bandeira de ${item.name}`;
    img.loading = "lazy";
    media.appendChild(img);

    const body = document.createElement("div");
    body.className = "summary-body";

    const title = document.createElement(titleTag);
    title.textContent = item.name;

    const description = document.createElement("p");
    description.textContent = text;

    const summaryType = item.countryCode ? "state" : "country";
    const url = createUrlLink(urlFor(item, summaryType));

    body.append(title, description, url);
    card.append(media, body);
    return card;
  }

  function renderGrid(targetId, items, type) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = "";
    items.forEach((item) => target.appendChild(createCard(item, type)));
  }

  function renderHome() {
    const input = document.getElementById("global-search");
    const grid = document.getElementById("listing-grid");
    const title = document.getElementById("listing-title");
    const copy = document.getElementById("listing-copy");
    const empty = document.getElementById("empty-state");

    const searchIndex = [
      ...data.countries.map((item) => ({ ...item, type: "country", search: `${item.name} ${item.code}` })),
      ...data.states.map((item) => ({ ...item, type: "state", search: `${item.name} ${item.code} ${item.countryCode}` })),
      ...data.cities.map((item) => ({ ...item, type: "city", search: `${item.name} ${item.slug} ${item.stateCode} ${item.countryCode}` }))
    ];

    function draw(items, mode) {
      grid.innerHTML = "";
      items.forEach((item) => grid.appendChild(createCard(item, item.type || "country")));
      empty.hidden = items.length > 0;
      title.textContent = mode === "search" ? "Search results" : "All countries";
      copy.textContent = mode === "search"
        ? "Click a result to open the correct page."
        : "Click a flag to open that country page.";
    }

    draw(data.countries.map((item) => ({ ...item, type: "country" })), "home");

    input.addEventListener("input", () => {
      const query = normalize(input.value);
      if (!query) {
        draw(data.countries.map((item) => ({ ...item, type: "country" })), "home");
        return;
      }

      const results = searchIndex.filter((item) => normalize(item.search).includes(query));
      draw(results, "search");
    });
  }

  function renderCountry() {
    const code = params.get("country");
    const country = countryMap.get(code);
    const summary = document.getElementById("country-summary");
    const grid = document.getElementById("country-listing-grid");
    const empty = document.getElementById("country-empty");
    const crumb = document.getElementById("country-crumb");
    const title = document.getElementById("country-listing-title");
    const copy = document.getElementById("country-listing-copy");

    if (!country) {
      title.textContent = "Country not found";
      copy.textContent = "Go back to the home page and try a new search.";
      empty.hidden = false;
      empty.textContent = "This country was not found.";
      return;
    }

    document.title = `${country.name} | Flags SeedGrid`;
    crumb.textContent = country.name;
    summary.appendChild(
      createSummary(
        country,
        "h1",
        `Flag of ${country.name}. Below are the available states for this country.`
      )
    );

    const states = (statesByCountry[code] || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    renderGrid("country-listing-grid", states, "state");
    empty.hidden = states.length > 0;

    if (!states.length) {
      title.textContent = `${country.name} states`;
      copy.textContent = "At the moment, this country does not have states registered in this collection.";
    } else {
      title.textContent = `${country.name} states`;
      copy.textContent = "Click a state to open the page with the available cities.";
    }
  }

  function renderState() {
    const countryCode = params.get("country");
    const stateCode = params.get("state");
    const country = countryMap.get(countryCode);
    const state = data.states.find((item) => item.countryCode === countryCode && item.code === stateCode);
    const countrySummary = document.getElementById("state-country-summary");
    const stateSummary = document.getElementById("state-summary");
    const grid = document.getElementById("state-listing-grid");
    const empty = document.getElementById("state-empty");
    const title = document.getElementById("state-listing-title");
    const copy = document.getElementById("state-listing-copy");
    const stateCrumb = document.getElementById("state-crumb");
    const countryBack = document.getElementById("country-back-link");

    if (!country || !state) {
      title.textContent = "State not found";
      copy.textContent = "Go back to the home page and try a new search.";
      empty.hidden = false;
      empty.textContent = "This state was not found.";
      return;
    }

    document.title = `${state.name} | Flags SeedGrid`;
    stateCrumb.textContent = state.name;
    countryBack.textContent = country.name;
    countryBack.href = `./country.html?country=${country.code}`;

    countrySummary.appendChild(
      createSummary(
        country,
        "h2",
        `Country: ${country.name}.`
      )
    );

    stateSummary.appendChild(
      createSummary(
        state,
        "h1",
        `State: ${state.name}. Below are the available cities for this state.`
      )
    );

    const cities = (citiesByState[`${countryCode}-${stateCode}`] || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    renderGrid("state-listing-grid", cities, "city");
    empty.hidden = cities.length > 0;
    title.textContent = `${state.name} cities`;
    copy.textContent = cities.length
      ? "The cities below belong to this state."
      : "At the moment, this state does not have cities registered in this collection.";
  }

  if (page === "home") renderHome();
  if (page === "country") renderCountry();
  if (page === "state") renderState();
})();
