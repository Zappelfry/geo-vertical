import { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { Category, CATEGORY_DEFINITIONS } from '../constants';
import { t } from '../i18n';

interface CategoryMenuProps {
  selected: Category[];
  onSelect: (categories: Category[]) => void;
  onClose: () => void;
  onTextSearch: (query: string) => void;
  isSearching: boolean;
  language: string;
}

const MAX_CATEGORIES = 5;

export function CategoryMenu({ selected, onSelect, onTextSearch, isSearching, language }: CategoryMenuProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  const groups = useMemo(() => [...new Set(CATEGORY_DEFINITIONS.map((item) => item.group))].sort((a, b) => a.localeCompare(b, 'de')), []);

  const toggleCategory = (category: Category) => {
    if (selected.includes(category)) { onSelect(selected.filter((item) => item !== category)); return; }
    if (selected.length < MAX_CATEGORIES) onSelect([...selected, category]);
  };
  const toggleGroup = (group: string) => setOpenGroups((groupsOpen) => { const next = new Set(groupsOpen); next.has(group) ? next.delete(group) : next.add(group); return next; });

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      <header className="px-6 pb-4 pt-7 text-center"><h2 className="font-headline text-3xl font-bold tracking-tight text-on-background">{t(language, 'whatFind')}</h2><p className="mt-2 text-sm text-on-surface-variant">{t(language, 'chooseCategories')}</p></header>
      <main className="flex-1 overflow-y-auto px-6 pb-28">
        <section className="mb-5 rounded-2xl border border-primary/20 bg-surface-container p-3"><form onSubmit={(event) => { event.preventDefault(); if (query.trim()) onTextSearch(query.trim()); }} className="flex gap-2"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(language, 'freeSearch')} className="min-w-0 flex-1 bg-transparent px-2 text-sm text-on-surface outline-none placeholder:text-on-surface-variant" /><button type="submit" disabled={!query.trim() || isSearching} className="rounded-xl bg-primary px-4 text-on-primary disabled:opacity-50" aria-label={t(language, 'freeSearch')}><Search className={`h-5 w-5 ${isSearching ? 'animate-spin' : ''}`} /></button></form><p className="mt-2 px-2 font-label text-[10px] font-bold uppercase tracking-widest text-primary">{t(language, 'freeSearch')}</p></section>
        <div className="mb-3 flex gap-2"><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={t(language, 'filterCategories')} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-surface-container px-3 py-2 text-sm text-on-surface outline-none" /><span className="rounded-xl border border-primary/20 px-3 py-2 font-label text-xs text-primary">{selected.length}/{MAX_CATEGORIES}</span></div>
        {selected.length > 0 && <section className="mb-4 rounded-2xl border border-primary/30 bg-primary/10 p-3"><p className="mb-2 font-label text-[10px] font-bold uppercase tracking-widest text-primary">{t(language, 'selected')}</p><div className="space-y-2">{selected.map((category) => <label key={category} className="flex items-center gap-3 rounded-xl bg-background/30 px-3 py-2 text-sm font-bold text-on-surface"><input type="checkbox" checked onChange={() => toggleCategory(category)} className="h-5 w-5 accent-primary" />{category}</label>)}</div></section>}
        <div className="space-y-2">{groups.map((group) => { const options = CATEGORY_DEFINITIONS.filter((item) => item.group === group && item.id.toLocaleLowerCase('de').includes(filter.toLocaleLowerCase('de'))).sort((a, b) => a.id.localeCompare(b.id, 'de')); if (!options.length) return null; const isOpen = openGroups.has(group) || Boolean(filter); return <section key={group} className="overflow-hidden rounded-2xl border border-white/10 bg-surface-container"><button onClick={() => toggleGroup(group)} className="flex w-full items-center justify-between px-4 py-4 text-left"><span className="font-headline font-bold text-on-surface">{group}</span><ChevronDown className={`h-5 w-5 text-primary transition-transform ${isOpen ? 'rotate-180' : ''}`} /></button>{isOpen && <div className="grid grid-cols-1 gap-2 border-t border-white/10 p-3 sm:grid-cols-2">{options.map((item) => { const active = selected.includes(item.id); const disabled = !active && selected.length >= MAX_CATEGORIES; return <button key={item.id} onClick={() => toggleCategory(item.id)} disabled={disabled} className={`rounded-xl border px-3 py-3 text-left text-sm transition-all ${active ? 'border-primary bg-primary/20 text-primary' : 'border-white/10 bg-background/30 text-on-surface hover:border-primary/40'} disabled:cursor-not-allowed disabled:opacity-40`}><span className="font-bold">{item.id}</span></button>; })}</div>}</section>; })}</div>
      </main>
    </div>
  );
}
