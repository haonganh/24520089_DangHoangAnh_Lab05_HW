import React, { useMemo } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { filterEvidence } from './evidence.js';

export function EvidenceGrid() {
  const { evidenceList, filterTag, filterStage, currentPage, pageSize, loading } = useAppState();
  const dispatch = useAppDispatch();
  const filtered = useMemo(() => filterEvidence(evidenceList, filterTag, filterStage), [evidenceList, filterTag, filterStage]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(currentPage, pages);
  const paginated = useMemo(() => filtered.slice((page - 1) * pageSize, page * pageSize), [filtered, page, pageSize]);
  return <section className="evidence-section" aria-labelledby="evidence-title">
    <h2 id="evidence-title">Evidence index</h2>
    {!loading && !filtered.length && <p>No matching evidence.</p>}
    <div className="evidence-grid">{paginated.map(item => <article className="evidence-card" key={item._id}><h3>{item.title}</h3><p>{item.stage}</p></article>)}</div>
    {filtered.length > 0 && <nav aria-label="Evidence pages"><button type="button" disabled={page <= 1} onClick={() => dispatch({ type: 'SET_PAGE', page: page - 1 })}>Previous</button><span aria-live="polite"> Page {page} of {pages} </span><button type="button" disabled={page >= pages} onClick={() => dispatch({ type: 'SET_PAGE', page: page + 1 })}>Next</button></nav>}
  </section>;
}
