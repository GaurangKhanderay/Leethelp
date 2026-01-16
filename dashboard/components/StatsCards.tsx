'use client'

import { motion } from 'framer-motion'
import { UserStats, DailyStats } from '@/lib/types'
import { TrendingUp, Target, Lightbulb, Calendar } from 'lucide-react'

interface StatsCardsProps {
  totals: UserStats
  daily: DailyStats[]
}

export default function StatsCards({ totals, daily }: StatsCardsProps) {
  const solveRate = totals.attempted > 0 ? Math.round((totals.solved / totals.attempted) * 100) : 0
  const currentStreak = calculateStreak(daily)

  const cards = [
    {
      title: 'Problems Attempted',
      value: totals.attempted,
      icon: Target,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/20',
      borderColor: 'border-blue-500/30',
    },
    {
      title: 'Problems Solved',
      value: totals.solved,
      icon: TrendingUp,
      color: 'text-green-400',
      bgColor: 'bg-green-500/20',
      borderColor: 'border-green-500/30',
    },
    {
      title: 'Hints Used',
      value: totals.hints,
      icon: Lightbulb,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/20',
      borderColor: 'border-yellow-500/30',
    },
    {
      title: 'Current Streak',
      value: `${currentStreak} days`,
      icon: Calendar,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/20',
      borderColor: 'border-purple-500/30',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          whileHover={{ scale: 1.02, y: -5 }}
          className={`glass rounded-xl p-6 border ${card.borderColor} ${card.bgColor} backdrop-blur-sm`}
        >
          <div className="flex items-center justify-between mb-4">
            <card.icon className={`w-8 h-8 ${card.color}`} />
            <div className={`w-3 h-3 rounded-full ${card.bgColor} ${card.borderColor} border`} />
          </div>
          
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: index * 0.1 + 0.2 }}
            className="space-y-2"
          >
            <h3 className="text-gray-300 text-sm font-medium">{card.title}</h3>
            <motion.p
              key={card.value}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className={`text-3xl font-bold ${card.color}`}
            >
              {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
            </motion.p>
          </motion.div>

          {card.title === 'Problems Solved' && totals.attempted > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-400 mb-1">
                <span>Solve Rate</span>
                <span>{solveRate}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${solveRate}%` }}
                  transition={{ delay: index * 0.1 + 0.4, duration: 0.8 }}
                  className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full"
                />
              </div>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  )
}

function calculateStreak(daily: DailyStats[]): number {
  if (daily.length === 0) return 0
  
  let streak = 0
  const today = new Date().toISOString().split('T')[0]
  const sortedDaily = [...daily].sort((a, b) => b.day.localeCompare(a.day))
  
  for (const day of sortedDaily) {
    if (day.solved > 0) {
      streak++
    } else {
      break
    }
  }
  
  return streak
}
