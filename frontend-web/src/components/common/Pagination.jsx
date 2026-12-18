import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({ meta, onPageChange }) => {
  if (!meta || meta.totalPages <= 1) return null;
  const { page, totalPages, total } = meta;

  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) return i + 1;
    if (page <= 4) return i + 1;
    if (page >= totalPages - 3) return totalPages - 6 + i;
    return page - 3 + i;
  });

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 20,
        paddingTop: 14,
        borderTop: '1px solid var(--border-color)',
      }}
    >
      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        {total} result{total !== 1 ? 's' : ''} · Page{' '}
        <strong style={{ color: 'var(--text-secondary)' }}>{page}</strong> of{' '}
        <strong style={{ color: 'var(--text-secondary)' }}>{totalPages}</strong>
      </span>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <button
          type="button"
          className="btn btn-sm btn-secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          style={{ padding: '7px 10px' }}
        >
          <ChevronLeft size={15} />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: p === page ? 'none' : '1px solid var(--border-color)',
              background: p === page ? 'var(--brand-dark)' : 'var(--bg-surface)',
              color: p === page ? '#fff' : 'var(--text-secondary)',
              fontSize: '0.8125rem',
              fontWeight: p === page ? 700 : 500,
              cursor: 'pointer',
              transition: 'all 0.14s ease',
            }}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          className="btn btn-sm btn-secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          style={{ padding: '7px 10px' }}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};
