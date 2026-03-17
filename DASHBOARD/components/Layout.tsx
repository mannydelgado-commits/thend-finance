import Link from 'next/link'
import { useRouter } from 'next/router'

interface LayoutProps {
  children: React.ReactNode
}

const navItems = [
  { href: '/', label: 'Dashboard', icon: '◉' },
  { href: '/watchlist', label: 'Watchlist', icon: '📋' },
  { href: '/net-cash', label: 'Net Cash Security', icon: '🛡' },
  { href: '/fcf-durability', label: 'FCF Durability', icon: '💎' },
  { href: '/insider', label: 'Insider Activity', icon: '👥' },
  { href: '/valuation', label: 'Valuation', icon: '💰' },
  { href: '/indicators', label: 'Indicators', icon: '📊' },
  { href: '/stocks', label: 'AI Analysis', icon: '🤖' },
]

export default function Layout({ children }: LayoutProps) {
  const router = useRouter()

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1>Thend.finance</h1>
        <nav>
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div className={`nav-item ${router.pathname === item.href ? 'active' : ''}`}>
                {item.icon} {item.label}
              </div>
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
