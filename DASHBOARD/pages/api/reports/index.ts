import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

type ResponseData = {
  reports: Array<{
    filename: string
    date: string
    content: string
  }>
}

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  const reportsDir = path.join(process.cwd(), '../../daily-stock-analysis/reports')
  
  try {
    if (!fs.existsSync(reportsDir)) {
      return res.status(200).json({ reports: [] })
    }

    const files = fs.readdirSync(reportsDir)
      .filter(f => f.startsWith('report_') && f.endsWith('.md'))
      .sort()
      .reverse()
      .slice(0, 10)

    const reports = files.map(filename => {
      const content = fs.readFileSync(path.join(reportsDir, filename), 'utf-8')
      const match = filename.match(/report_(\d{8})/)
      const date = match ? `${match[1].slice(0,4)}-${match[1].slice(4,6)}-${match[1].slice(6,8)}` : filename
      
      return {
        filename,
        date,
        content: content.slice(0, 5000) // Limit content size
      }
    })

    res.status(200).json({ reports })
  } catch (error) {
    console.error('Error reading reports:', error)
    res.status(200).json({ reports: [] })
  }
}
