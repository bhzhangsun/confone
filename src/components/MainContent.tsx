import { Copy, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

export function MainContent() {
  return (
    <main className="relative py-6 lg:py-8 px-6 lg:px-10">
      <div className="mx-auto w-full min-w-0">
        {/* Breadcrumb and actions */}
        <div className="mb-4 flex items-center justify-between space-x-2">
          <h1 className="scroll-m-20 text-3xl font-bold tracking-tight">Introduction</h1>
          <div className="flex items-center space-x-2">
            <button className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 rounded-md px-3">
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Page</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 w-8 rounded-md">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 w-8 rounded-md">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="pb-12 pt-4">
          <p className="text-lg text-muted-foreground leading-7">
            shadcn/ui is a set of beautifully-designed, accessible components and a code distribution platform. Works with your favorite frameworks and AI models. Open Source. Open Code.
          </p>

          <p className="leading-7 mt-6 font-semibold text-foreground">
            This is not a component library. It is how you build your component library.
          </p>

          <p className="leading-7 mt-6 text-muted-foreground">
            You know how most traditional component libraries work: you install a package from NPM, import the components, and use them in your app.
          </p>

          <p className="leading-7 mt-6 text-muted-foreground">
            This approach works well until you need to customize a component to fit your design system or require one that isn't included in the library. Often, you end up wrapping library components, writing workarounds to override styles, or mixing components from different libraries with incompatible APIs.
          </p>

          <p className="leading-7 mt-6 text-muted-foreground">
            This is what shadcn/ui aims to solve. It is built around the following principles:
          </p>

          <ul className="my-6 ml-6 list-disc [&>li]:mt-2">
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Open Code:</strong> The top layer of your component code is open for modification.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Composition:</strong> Every component uses a common, composable interface, making them predictable.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Distribution:</strong> A flat-file schema and command-line tool make it easy to distribute components.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Beautiful Defaults:</strong> Carefully chosen default styles, so you get great design out-of-the-box.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">AI-Ready:</strong> Open code for LLMs to read, understand, and improve.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Open Code:</strong> The top layer of your component code is open for modification.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Composition:</strong> Every component uses a common, composable interface, making them predictable.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Distribution:</strong> A flat-file schema and command-line tool make it easy to distribute components.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Beautiful Defaults:</strong> Carefully chosen default styles, so you get great design out-of-the-box.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">AI-Ready:</strong> Open code for LLMs to read, understand, and improve.
            </li><li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Open Code:</strong> The top layer of your component code is open for modification.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Composition:</strong> Every component uses a common, composable interface, making them predictable.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Distribution:</strong> A flat-file schema and command-line tool make it easy to distribute components.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Beautiful Defaults:</strong> Carefully chosen default styles, so you get great design out-of-the-box.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">AI-Ready:</strong> Open code for LLMs to read, understand, and improve.
            </li><li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Open Code:</strong> The top layer of your component code is open for modification.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Composition:</strong> Every component uses a common, composable interface, making them predictable.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Distribution:</strong> A flat-file schema and command-line tool make it easy to distribute components.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Beautiful Defaults:</strong> Carefully chosen default styles, so you get great design out-of-the-box.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">AI-Ready:</strong> Open code for LLMs to read, understand, and improve.
            </li><li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Open Code:</strong> The top layer of your component code is open for modification.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Composition:</strong> Every component uses a common, composable interface, making them predictable.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Distribution:</strong> A flat-file schema and command-line tool make it easy to distribute components.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">Beautiful Defaults:</strong> Carefully chosen default styles, so you get great design out-of-the-box.
            </li>
            <li className="text-muted-foreground">
              <strong className="font-semibold text-foreground">AI-Ready:</strong> Open code for LLMs to read, understand, and improve.
            </li>
          </ul>
        </div>
      </div>
    </main>
  )
}
