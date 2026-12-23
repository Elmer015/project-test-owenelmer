import './App.css'
import { useEffect, useState } from 'react'

const navigationItems = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Ideas', href: '/ideas' },
  { label: 'Careers', href: '/careers' },
  { label: 'Contact', href: '/contact' },
]

const pageSizeOptions = [10, 20, 50]
const sortOptions = [
  { label: 'Newest', value: '-published_at' },
  { label: 'Oldest', value: 'published_at' },
]

function formatDate(date) {
  return new Date(date)
    .toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .toUpperCase()
}

function PostCard({ post }) {
  const [imageFailed, setImageFailed] = useState(false)
  const imageUrl = post.medium_image?.[0]?.url || post.small_image?.[0]?.url

  return (
    <article className="post-card">
      <div className="post-image-wrap">
        {imageUrl && !imageFailed ? (
          <img
            className="post-image"
            src={imageUrl}
            alt={post.title}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="post-image-empty">
            {imageUrl ? 'Image unavailable' : 'No image'}
          </div>
        )}
      </div>
      <div className="post-content">
        <p className="post-date">{formatDate(post.published_at)}</p>
        <h2 className="post-title">{post.title}</h2>
      </div>
    </article>
  )
}

function App() {
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
  const [pageSize, setPageSize] = useState(() => {
    const savedPageSize = Number(localStorage.getItem('pageSize'))
    return pageSizeOptions.includes(savedPageSize) ? savedPageSize : 10
  })
  const [sort, setSort] = useState(() => {
    const savedSort = localStorage.getItem('sort')
    return sortOptions.some((option) => option.value === savedSort)
      ? savedSort
      : '-published_at'
  })
  const [page, setPage] = useState(() => {
    const savedPage = Number(localStorage.getItem('page'))
    return Number.isInteger(savedPage) && savedPage > 0 ? savedPage : 1
  })
  const [pagination, setPagination] = useState({
    from: null,
    to: null,
    total: null,
    lastPage: null,
  })
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [scrollTop, setScrollTop] = useState(() => window.scrollY)
  const [headerVisible, setHeaderVisible] = useState(true)
  const [headerScrolled, setHeaderScrolled] = useState(() => window.scrollY > 0)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let animationFrame = null
    let previousScrollTop = window.scrollY

    const updateScrollPosition = () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame)
      }
      animationFrame = requestAnimationFrame(() => {
        const currentScrollTop = window.scrollY
        const scrollDifference = currentScrollTop - previousScrollTop

        if (currentScrollTop <= 0) {
          setHeaderVisible(true)
          setHeaderScrolled(false)
        } else {
          setHeaderScrolled(true)
          if (scrollDifference > 4 && currentScrollTop > 100) {
            setHeaderVisible(false)
          } else if (scrollDifference < -4) {
            setHeaderVisible(true)
          }
        }

        if (!prefersReducedMotion) {
          setScrollTop(currentScrollTop)
        }
        previousScrollTop = currentScrollTop
      })
    }

    window.addEventListener('scroll', updateScrollPosition, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateScrollPosition)
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    params.set('page[number]', String(page))
    params.set('page[size]', String(pageSize))
    params.append('append[]', 'small_image')
    params.append('append[]', 'medium_image')
    params.set('sort', sort)

    async function getPosts() {
      localStorage.setItem('pageSize', String(pageSize))
      localStorage.setItem('sort', sort)
      localStorage.setItem('page', String(page))
      setLoading(true)
      setError('')

      try {
        const response = await fetch(`/api/ideas?${params.toString()}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`)
        }

        const result = await response.json()
        const lastPage = Number(result.meta?.last_page)
        if (Number.isInteger(lastPage) && lastPage > 0 && page > lastPage) {
          setPage(lastPage)
          return
        }
        setPosts(Array.isArray(result.data) ? result.data : [])
        setPagination({
          from: result.meta?.from ?? null,
          to: result.meta?.to ?? null,
          total: result.meta?.total ?? null,
          lastPage: result.meta?.last_page ?? null,
        })
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : 'Unknown error')
          setPagination({ from: null, to: null, total: null, lastPage: null })
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    getPosts()
    return () => controller.abort()
  }, [page, pageSize, sort])

  const lastPage = pagination.lastPage || 1
  const getVisiblePages = () => {
    if (lastPage <= 5) {
      return Array.from({ length: lastPage }, (_, index) => index + 1)
    }

    if (page <= 3) {
      return [1, 2, 3, 4, 'ellipsis-end', lastPage]
    }

    if (page >= lastPage - 2) {
      return [1, 'ellipsis-start', lastPage - 3, lastPage - 2, lastPage - 1, lastPage]
    }

    return [1, 'ellipsis-start', page - 1, page, page + 1, 'ellipsis-end', lastPage]
  }

  const goToPage = (nextPage) => {
    const targetPage = Math.min(Math.max(nextPage, 1), lastPage)
    if (targetPage !== page) {
      setPage(targetPage)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <>
      <header
        className={`header${headerVisible ? '' : ' header-hidden'}${headerScrolled ? ' header-scrolled' : ''}`}
      >
        <div className="header-inner">
          <a className="header-brand" href="/" aria-label="Suitmedia home">
            <img className="header-logo" src="/suitmedia-logo.png" alt="Suitmedia" />
          </a>
          <nav className="nav" aria-label="Main navigation">
            {navigationItems.map(({ label, href }) => {
              const isActive = currentPath === href

              return (
                <a
                  key={href}
                  className={`nav-link${isActive ? ' nav-active' : ''}`}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {label}
                </a>
              )
            })}
          </nav>
        </div>
      </header>
      <main className="min-h-screen bg-white">
        <section className="banner">
          <img
            className="banner-image"
            src="/banner.jpeg"
            alt=""
            aria-hidden="true"
            style={{ transform: `translate3d(0, ${Math.min(scrollTop * 0.22, 70)}px, 0) scale(1.12)` }}
          />
          <div
            className="banner-text"
            style={{ transform: `translate3d(0, ${Math.min(scrollTop * -0.12, 0)}px, 0)` }}
          >
            <h1>Ideas</h1>
            <p>Where all our great things begin</p>
          </div>
        </section>
        <div className="page-controls">
          <p className="showing-range">
            {!loading && !error && pagination.from && pagination.to && pagination.total
              ? `Showing ${pagination.from} - ${pagination.to} of ${pagination.total}`
              : 'Showing 0 - 0'}
          </p>
          <div className="control-options">
            <div className="page-size-control">
              <label htmlFor="page-size">Show per page:</label>
              <select
                id="page-size"
                value={pageSize}
                onChange={(event) => {
                  setPage(1)
                  setPageSize(Number(event.target.value))
                }}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
            <div className="sort-control">
              <label htmlFor="sort-by">Sort by:</label>
              <select
                id="sort-by"
                value={sort}
                onChange={(event) => {
                  setPage(1)
                  setSort(event.target.value)
                }}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {loading && <p className="post-message">Loading posts...</p>}
        {error && <p className="post-message" role="alert">Failed to load posts: {error}</p>}
        {!loading && !error && (
          <section className="post-grid" aria-label="Ideas posts">
            {posts.map((post) => <PostCard key={post.id} post={post} />)}
          </section>
        )}
        {!loading && !error && pagination.total > 0 && (
          <nav className="pagination" aria-label="Ideas pagination">
            <button
              className="pagination-arrow"
              type="button"
              aria-label="First page"
              disabled={page === 1}
              onClick={() => goToPage(1)}
            >
              &#171;
            </button>
            <button
              className="pagination-arrow"
              type="button"
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => goToPage(page - 1)}
            >
              &#8249;
            </button>
            {getVisiblePages().map((pageNumber) =>
              typeof pageNumber === 'number' ? (
                <button
                  key={pageNumber}
                  className={`pagination-number${pageNumber === page ? ' pagination-active' : ''}`}
                  type="button"
                  aria-label={`Page ${pageNumber}`}
                  aria-current={pageNumber === page ? 'page' : undefined}
                  onClick={() => goToPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ) : (
                <span key={pageNumber} className="pagination-ellipsis" aria-hidden="true">
                  ...
                </span>
              )
            )}
            <button
              className="pagination-arrow"
              type="button"
              aria-label="Next page"
              disabled={page === lastPage}
              onClick={() => goToPage(page + 1)}
            >
              &#8250;
            </button>
            <button
              className="pagination-arrow"
              type="button"
              aria-label="Last page"
              disabled={page === lastPage}
              onClick={() => goToPage(lastPage)}
            >
              &#187;
            </button>
          </nav>
        )}
      </main>
    </>
  )
}

export default App
