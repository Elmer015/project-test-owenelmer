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
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    from: null,
    to: null,
    total: null,
  })
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
        setPosts(Array.isArray(result.data) ? result.data : [])
        setPagination({
          from: result.meta?.from ?? null,
          to: result.meta?.to ?? null,
          total: result.meta?.total ?? null,
        })
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : 'Unknown error')
          setPagination({ from: null, to: null, total: null })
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

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <a className="header-brand" href="/" aria-label="Suitmedia home">
            Suitmedia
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
          <div className="banner-text">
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
      </main>
    </>
  )
}

export default App
