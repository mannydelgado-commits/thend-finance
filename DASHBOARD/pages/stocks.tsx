import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'

interface StockReport {
  filename: string
  date: string
  content: string
}

export default function StockAnalysis() {
  const [reports, setReports] = useState<StockReport[]>([])
  const [selectedReport, setSelectedReport] = useState<StockReport | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchReports()
  }, [])

  const fetchReports = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/reports')
      if (response.ok) {
        const data = await response.json()
        setReports(data.reports || [])
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error)
    }
    setLoading(false)
  }

  const formatDate = (filename: string) => {
    const match = filename.match(/report_(\d{8})/)
    if (match) {
      const date = match[1]
      return date.slice(0,4) + '-' + date.slice(4,6) + '-' + date.slice(6,8)
    }
    return filename
  }

  return (
    <Layout>
      <div className="stocks-page">
        <div className="page-header">
          <h2>AI Stock Analysis / AI股票分析</h2>
          <button className="refresh-btn" onClick={fetchReports}>
            Refresh / 刷新
          </button>
        </div>

        <div className="stocks-layout">
          <div className="stocks-sidebar">
            <h3>Recent Reports / 最近报告</h3>
            <div className="report-list">
              {loading ? (
                <div className="loading">Loading... / 加载中...</div>
              ) : reports.length > 0 ? (
                reports.map((report) => (
                  <div
                    key={report.filename}
                    className={"report-item " + (selectedReport?.filename === report.filename ? 'active' : '')}
                    onClick={() => setSelectedReport(report)}
                  >
                    <span className="report-date">{formatDate(report.filename)}</span>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  No reports yet. Run analysis to generate reports.
                  <br/>
                  暂无报告。请运行分析生成报告。
                </div>
              )}
            </div>
          </div>

          <div className="stocks-content">
            {selectedReport ? (
              <div className="report-viewer">
                <h3>{formatDate(selectedReport.filename)} Analysis / 分析报告</h3>
                <div className="report-content">
                  <pre>{selectedReport.content}</pre>
                </div>
              </div>
            ) : (
              <div className="welcome-card">
                <h3>Welcome to AI Stock Analysis / AI股票分析欢迎页</h3>
                <p>
                  This module provides AI-powered analysis of A-share, HK, and US stocks.
                  <br/>
                  本模块提供A股、港股和美股的AI驱动分析。
                </p>
                <div className="features-grid">
                  <div className="feature-card">
                    <h4>Technical Analysis / 技术分析</h4>
                    <p>MA signals, trend analysis, 多头排列 detection / MA信号、趋势分析、多头排列检测</p>
                  </div>
                  <div className="feature-card">
                    <h4>Sentiment Analysis / 舆情分析</h4>
                    <p>News monitoring, social sentiment, 舆情监测 / 新闻监控、社交情绪分析</p>
                  </div>
                  <div className="feature-card">
                    <h4>Decision Dashboard / 决策仪表盘</h4>
                    <p>Buy/Sell/Hold signals with 精确买卖点位 / 买入/卖出/持有信号及精确买卖点</p>
                  </div>
                  <div className="feature-card">
                    <h4>Market Review / 大盘复盘</h4>
                    <p>Daily market overview, 板块涨跌 / 每日市场概览、板块涨跌</p>
                  </div>
                  <div className="feature-card">
                    <h4>Strategy System / 策略系统</h4>
                    <p>Built-in A-share 三段式复盘 & US Regime Strategy / 内置A股三段式复盘及美股Regime策略</p>
                  </div>
                  <div className="feature-card">
                    <h4>Smart Import / 智能导入</h4>
                    <p>Import from image, CSV, clipboard / 支持图片、CSV、剪贴板导入</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .stocks-page { height: 100%; }
        .stocks-layout { display: grid; grid-template-columns: 250px 1fr; gap: 20px; height: calc(100vh - 120px); }
        .stocks-sidebar { background: #1a1a2e; border-radius: 12px; padding: 16px; overflow-y: auto; }
        .stocks-sidebar h3 { color: #9ca3af; font-size: 12px; text-transform: uppercase; margin-bottom: 12px; }
        .report-list { display: flex; flex-direction: column; gap: 8px; }
        .report-item { padding: 12px; border-radius: 8px; cursor: pointer; background: #252540; transition: all 0.2s; }
        .report-item:hover { background: #2d2d4a; }
        .report-item.active { background: #4f46e5; }
        .report-date { color: #e5e7eb; font-size: 14px; }
        .stocks-content { background: #1a1a2e; border-radius: 12px; padding: 24px; overflow-y: auto; }
        .welcome-card h3 { color: #fff; margin-bottom: 16px; }
        .welcome-card p { color: #9ca3af; margin-bottom: 24px; line-height: 1.8; }
        .features-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
        .feature-card { background: #252540; padding: 20px; border-radius: 12px; }
        .feature-card h4 { color: #fff; margin-bottom: 8px; }
        .feature-card p { color: #9ca3af; font-size: 14px; margin: 0; line-height: 1.6; }
        .report-content pre { white-space: pre-wrap; color: #e5e7eb; font-size: 14px; line-height: 1.6; }
        .loading, .empty-state { color: #6b7280; text-align: center; padding: 20px; line-height: 1.8; }
      `}</style>
    </Layout>
  )
}
