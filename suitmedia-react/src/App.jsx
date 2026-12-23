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
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    params.set('page[number]', '1')
    params.set('page[size]', '10')
    params.append('append[]', 'small_image')
    params.append('append[]', 'medium_image')
    params.set('sort', '-published_at')

    async function getPosts() {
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
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : 'Unknown error')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    getPosts()
    return () => controller.abort()
  }, [])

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
