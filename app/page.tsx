/**
 * Landing Page
 *
 * Introduces the pbjdiff experiment and provides navigation to:
 * - Graph visualization page (explore pre-seeded data)
 * - Editor page (submit new instructions)
 */

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-8">
      <main className="max-w-3xl">
        <div className="text-center space-y-8">
          <h1 className="text-6xl font-bold text-gray-900 dark:text-white">
            🥜 pbjdiff 🍓
          </h1>

          <p className="text-2xl text-gray-700 dark:text-gray-300 font-medium">
            The PB&J Instruction Divergence Experiment
          </p>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 space-y-6 text-left">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              The Classic Classroom Experiment
            </h2>

            <p className="text-gray-700 dark:text-gray-300">
              Remember that experiment where a teacher asks students to write instructions
              for making a PB&J sandwich, then follows them literally? The results are
              always hilariously diverse.
            </p>

            <p className="text-gray-700 dark:text-gray-300">
              This project explores how different people write instructions for the same
              simple task, using vector embeddings to map semantic similarities and
              differences between instruction styles.
            </p>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                What&apos;s Inside
              </h3>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li>✅ <strong>25 seeded instruction examples</strong> (technical, poetic, minimal, verbose, etc.)</li>
                <li>✅ <strong>148 embedded paragraph chunks</strong> using Voyage AI</li>
                <li>✅ <strong>Local vector database</strong> powered by LanceDB</li>
                <li>⏳ <strong>Graph visualization</strong> (coming soon!)</li>
              </ul>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="text-sm text-blue-900 dark:text-blue-200">
                <strong>📚 Learning Mode:</strong> This project is set up for exploration.
                Check out <code className="bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded">LEARNING_SYLLABUS.md</code> for
                guided exercises to understand how it all works.
              </p>
            </div>
          </div>

          <div className="flex gap-4 justify-center flex-wrap">
            <a
              href="/graph"
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors shadow-lg"
            >
              View Similarity Graph
            </a>
            <a
              href="/edit"
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg transition-colors shadow-lg"
            >
              Submit Instructions
            </a>
          </div>

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Read <a href="https://github.com" className="underline hover:text-gray-700 dark:hover:text-gray-300">CLAUDE.md</a> for full documentation
          </p>
        </div>
      </main>
    </div>
  );
}