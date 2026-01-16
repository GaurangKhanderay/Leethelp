'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Copy, Check } from 'lucide-react'

export default function ConnectExtension() {
  const [copied, setCopied] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  const extensionUrl = 'https://chrome.google.com/webstore/detail/leethelp/your-extension-id'
  const connectionCode = Math.random().toString(36).substring(2, 8).toUpperCase()

  const copyCode = async () => {
    await navigator.clipboard.writeText(connectionCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setShowInstructions(!showInstructions)}
        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg transition-all duration-200 flex items-center gap-2"
      >
        <Download className="w-4 h-4" />
        Connect Extension
      </motion.button>

      {showInstructions && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          className="absolute top-full right-0 mt-2 w-80 glass rounded-xl p-6 z-50"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Connect Your Extension</h3>
          
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-300 mb-2">1. Install the LeetHelp extension</p>
              <a
                href={extensionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 text-sm"
              >
                <Download className="w-4 h-4" />
                Download from Chrome Web Store
              </a>
            </div>

            <div>
              <p className="text-sm text-gray-300 mb-2">2. Copy this connection code</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-gray-800 text-white px-3 py-2 rounded font-mono text-sm">
                  {connectionCode}
                </code>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={copyCode}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-300" />
                  )}
                </motion.button>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-300 mb-2">3. Open extension options</p>
              <p className="text-xs text-gray-400">
                Right-click the extension icon → Options → paste the code
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowInstructions(false)}
            className="w-full mt-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Got it!
          </motion.button>
        </motion.div>
      )}
    </div>
  )
}
