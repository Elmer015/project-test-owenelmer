import './App.css'

const navigationItems = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Ideas', href: '/ideas' },
  { label: 'Careers', href: '/careers' },
  { label: 'Contact', href: '/contact' },
]

function App() {
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'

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
      </main>
    </>
  )
}

export default App
