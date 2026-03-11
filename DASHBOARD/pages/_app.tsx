import '@/styles/globals.css'
import type { AppProps } from 'next/app'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement)

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />
}
