import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { ConfigEditor } from './components/ConfigEditor'
import { NewConfigDialog } from './components/NewConfigDialog'

function App() {
  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <main className="flex-1 flex overflow-hidden">
            <ConfigEditor />
          </main>
        </div>
      </div>
      <NewConfigDialog />
    </div>
  )
}

export default App
