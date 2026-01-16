'use client'

import { motion } from 'framer-motion'
import { RecentEvent } from '@/lib/types'
import { CheckCircle, Target, Lightbulb, Clock } from 'lucide-react'

interface RecentActivityProps {
  events: RecentEvent[]
}

export default function RecentActivity({ events }: RecentActivityProps) {
  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'solve':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'attempt':
        return <Target className="w-5 h-5 text-blue-400" />
      case 'hint':
        return <Lightbulb className="w-5 h-5 text-yellow-400" />
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  const getEventColor = (eventType: string) => {
    switch (eventType) {
      case 'solve':
        return 'border-green-500/30 bg-green-500/10'
      case 'attempt':
        return 'border-blue-500/30 bg-blue-500/10'
      case 'hint':
        return 'border-yellow-500/30 bg-yellow-500/10'
      default:
        return 'border-gray-500/30 bg-gray-500/10'
    }
  }

  const getEventText = (event: RecentEvent) => {
    const problemTitle = event.problemTitle || event.problemSlug.replace(/-/g, ' ')
    switch (event.eventType) {
      case 'solve':
        return `Solved "${problemTitle}"`
      case 'attempt':
        return `Attempted "${problemTitle}"`
      case 'hint':
        return `Used hint for "${problemTitle}"`
      default:
        return `Action on "${problemTitle}"`
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return 'Just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  if (events.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="glass rounded-xl p-8 text-center"
      >
        <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">No Activity Yet</h3>
        <p className="text-gray-300">Start solving problems to see your progress here!</p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-xl p-6"
    >
      <h2 className="text-2xl font-bold text-white mb-6">Recent Activity</h2>
      
      <div className="space-y-4">
        {events.slice(0, 10).map((event, index) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ scale: 1.02, x: 5 }}
            className={`flex items-center gap-4 p-4 rounded-lg border ${getEventColor(event.eventType)} backdrop-blur-sm`}
          >
            <div className="flex-shrink-0">
              {getEventIcon(event.eventType)}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">
                {getEventText(event)}
              </p>
              <p className="text-gray-400 text-sm">
                {formatTime(event.createdAt)}
              </p>
            </div>
            
            <div className="flex-shrink-0 text-gray-400 text-sm">
              {event.eventType}
            </div>
          </motion.div>
        ))}
      </div>
      
      {events.length > 10 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 text-center"
        >
          <p className="text-gray-400 text-sm">
            Showing 10 of {events.length} recent activities
          </p>
        </motion.div>
      )}
    </motion.div>
  )
}
