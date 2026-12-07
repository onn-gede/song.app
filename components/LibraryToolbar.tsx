"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_LIBRARY_SORT,
  LIBRARY_FILTER_COOKIE,
  LIBRARY_FILTER_STORAGE_KEY,
  libraryFilterSearchParams,
  reconcileLibraryRouteValues,
  serializeLibraryFilters,
  type LibraryFilterValues,
} from "@/lib/library";
import { Icon } from "./Icon";
type Option = { id: string; name: string; short_code?: string | null };
type Values = LibraryFilterValues;

function valuesFromRoute(params: ReturnType<typeof useSearchParams>, initialFilters: Values): Values {
  return {
    q: params.get("q") ?? initialFilters.q,
    collection: params.get("collection") ?? initialFilters.collection,
    category: params.get("category") ?? initialFilters.category,
    key: params.get("key") ?? initialFilters.key,
    number: params.get("number") ?? initialFilters.number,
    status: params.get("status") ?? initialFilters.status,
    sort: params.get("sort") ?? initialFilters.sort,
    view: params.get("view") === "all" || initialFilters.view === "all" ? "all" : "paged",
  };
}

function sameValues(left: Values, right: Values) {
  return (Object.keys(left) as Array<keyof Values>).every((key) => left[key] === right[key]);
}

export function LibraryToolbar({
  collections,
  categories,
  keys,
  initialFilters,
  defaultCollection,
  basePath = "/songs",
}: {
  collections: Option[];
  categories: Option[];
  keys: string[];
  initialFilters: Values;
  defaultCollection: string;
  basePath?: string;
}) {
  const params = useSearchParams(),
    router = useRouter();
  const signature = params.toString();
  const [values, setValues] = useState<Values>(() => valuesFromRoute(params, initialFilters));
  const [advanced, setAdvanced] = useState(!!(params.get("number") || params.get("status")));
  const [composing, setComposing] = useState(false);
  const [pending, start] = useTransition();
  const first = useRef(true);
  const valuesRef = useRef(values);
  const queryDraftChanged = useRef(false);
  const acceptRouteQuery = useRef(false);
  const submittedQuery = useRef(params.get("q") || "");
  const input = useRef<HTMLInputElement>(null);
  const persist = useCallback((next: Values) => {
    const serialized = serializeLibraryFilters(next);
    try {
      localStorage.setItem(LIBRARY_FILTER_STORAGE_KEY, serialized);
    } catch {}
    document.cookie = `${LIBRARY_FILTER_COOKIE}=${serialized}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }, []);
  useEffect(() => {
    const allowHistoryQuery = () => {
      acceptRouteQuery.current = true;
    };
    window.addEventListener("popstate", allowHistoryQuery);
    return () => window.removeEventListener("popstate", allowHistoryQuery);
  }, []);
  useEffect(() => {
    const routeValues = valuesFromRoute(params, initialFilters);
    const preserveQueryDraft =
      queryDraftChanged.current && !acceptRouteQuery.current && routeValues.q !== valuesRef.current.q;
    const next = reconcileLibraryRouteValues(valuesRef.current, routeValues, preserveQueryDraft);
    if (!preserveQueryDraft) {
      submittedQuery.current = routeValues.q;
      queryDraftChanged.current = false;
    }
    acceptRouteQuery.current = false;
    valuesRef.current = next;
    setValues((current) => (sameValues(current, next) ? current : next));
    persist(next);
  }, [initialFilters, params, persist, signature]);
  const navigate = useCallback(
    (next: Values) => {
      valuesRef.current = next;
      submittedQuery.current = next.q;
      persist(next);
      const search = libraryFilterSearchParams(next);
      start(() => router.replace(`${basePath}?${search}`, { scroll: false }));
    },
    [persist, router, basePath],
  );
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (composing || values.q === submittedQuery.current) return;
    const query = values.q;
    const timer = window.setTimeout(() => navigate({ ...valuesRef.current, q: query }), 450);
    return () => window.clearTimeout(timer);
  }, [composing, navigate, values.q]);
  const change = (key: keyof Values, value: string, apply = true) => {
    const next = { ...valuesRef.current, [key]: value };
    if (key === "q") queryDraftChanged.current = true;
    valuesRef.current = next;
    setValues(next);
    if (apply) navigate(next);
  };
  const clear = () => {
    queryDraftChanged.current = true;
    const next: Values = {
      q: "",
      collection: defaultCollection,
      category: "",
      key: "",
      number: "",
      status: "",
      sort: DEFAULT_LIBRARY_SORT,
      view: "paged",
    };
    valuesRef.current = next;
    setValues(next);
    navigate(next);
  };
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const editing = target.closest('input,textarea,select,[contenteditable="true"]');
      if (e.key === "/" && !editing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  const chips = [
    { key: "q", value: params.get("q"), label: `Căutare: ${params.get("q")}` },
    {
      key: "collection",
      value: params.get("collection"),
      label: collections.find((c) => c.id === params.get("collection"))?.name || "Colecție",
    },
    {
      key: "category",
      value: params.get("category"),
      label: categories.find((c) => c.id === params.get("category"))?.name || "Categorie",
    },
    { key: "key", value: params.get("key"), label: `Tonalitate ${params.get("key")}` },
    { key: "number", value: params.get("number"), label: `Nr. ${params.get("number")}` },
    {
      key: "status",
      value: params.get("status"),
      label:
        (
          { needs_review: "De verificat", approved: "Verificate", failed: "Import eșuat" } as Record<
            string,
            string
          >
        )[params.get("status") || ""] || "Status import",
    },
  ].filter((chip) => chip.value);
  return (
    <form
      className="library-toolbar-v44"
      role="search"
      aria-label="Caută și filtrează cântările"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(valuesRef.current);
      }}
    >
      <div className="library-search-v44">
        <Icon name="search" size={22} />
        <input
          ref={input}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={160}
          value={values.q}
          onChange={(e) => change("q", e.target.value, false)}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={(event) => {
            queryDraftChanged.current = true;
            const next = { ...valuesRef.current, q: event.currentTarget.value };
            valuesRef.current = next;
            setValues(next);
            setComposing(false);
          }}
          placeholder="Caută după titlu, versuri sau număr…"
          aria-label="Caută în bibliotecă"
        />
        {values.q ? (
          <button type="button" aria-label="Șterge căutarea" onClick={() => change("q", "")}>
            <Icon name="close" size={18} />
          </button>
        ) : (
          <kbd>/</kbd>
        )}
      </div>
      <div className="library-filter-line">
        <label>
          <Icon name="folder" size={17} />
          <select
            aria-label="Colecție"
            value={values.collection}
            onChange={(e) => change("collection", e.target.value)}
          >
            <option value="">Toate colecțiile</option>
            {collections.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <Icon name="tag" size={17} />
          <select
            aria-label="Categorie"
            value={values.category}
            onChange={(e) => change("category", e.target.value)}
          >
            <option value="">Toate categoriile</option>
            {categories.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <Icon name="music" size={17} />
          <select aria-label="Tonalitate" value={values.key} onChange={(e) => change("key", e.target.value)}>
            <option value="">Orice tonalitate</option>
            {keys.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <button
          className={`library-more-filters${advanced ? " is-open" : ""}`}
          type="button"
          onClick={() => setAdvanced(!advanced)}
          aria-expanded={advanced}
          aria-controls="library-advanced-filters"
        >
          <Icon name="filter" size={17} />
          Mai multe filtre
          {values.number || values.status ? (
            <span className="filter-count">{Number(!!values.number) + Number(!!values.status)}</span>
          ) : null}
        </button>
        <button type="button" className="btn secondary" onClick={clear}>
          Resetează filtrele
        </button>
        <label className="library-sort">
          <select
            aria-label="Sortează cântările"
            value={values.sort}
            onChange={(e) => change("sort", e.target.value)}
          >
            <option value="title_asc">Titlu: A → Z</option>
            <option value="title_desc">Titlu: Z → A</option>
            <option value="most_sung">Cele mai des cântate</option>
            <option value="last_sung">Cântate recent în programe</option>
            <option value="created_desc">Adăugate recent</option>
            <option value="source_number_asc">Număr: crescător</option>
            <option value="source_number_desc">Număr: descrescător</option>
          </select>
        </label>
        <label className="library-mobile-view">
          <Icon name="list" size={17} />
          <select
            aria-label="Afișarea listei pe mobil"
            value={values.view}
            onChange={(e) => change("view", e.target.value)}
          >
            <option value="paged">Cu paginare</option>
            <option value="all">Fără paginare · scroll continuu</option>
          </select>
        </label>
      </div>
      <div id="library-advanced-filters" className="library-advanced-v44" hidden={!advanced}>
        <label className="label">
          Număr în colecție
          <input
            className="input"
            value={values.number}
            onChange={(e) => change("number", e.target.value, false)}
            placeholder="ex: 352"
          />
        </label>
        <label className="label">
          Starea importului
          <select
            className="select"
            value={values.status}
            onChange={(e) => change("status", e.target.value, false)}
          >
            <option value="">Toate stările</option>
            <option value="needs_review">De verificat</option>
            <option value="approved">Verificate</option>
            <option value="failed">Import eșuat</option>
          </select>
        </label>
        <button className="btn secondary" type="submit">
          Aplică filtrele
        </button>
      </div>
      {chips.length ? (
        <div className="library-active-filters" aria-label="Filtre active">
          {chips.map((chip) => (
            <button
              type="button"
              key={chip.key}
              onClick={() => change(chip.key as keyof Values, "")}
              aria-label={`Elimină filtrul ${chip.label}`}
            >
              {chip.label}
              <Icon name="close" size={13} />
            </button>
          ))}
          <button type="button" className="clear-all-filters" onClick={clear}>
            Resetează tot
          </button>
        </div>
      ) : null}
      {pending ? (
        <span className="library-update-status" role="status">
          Se actualizează lista…
        </span>
      ) : null}
    </form>
  );
}
