"use client";

import Image from "next/image";
import { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import CodeEditor from "./components/CodeEditor";
import { buildDataflowState, parseCode } from "./lib/parser";
import ASTDataflowEditor from "./components/ASTDataflowEditor";

/*
// Dynamically import the ASTDataflowEditor to avoid SSR issues
const ASTDataflowEditor = dynamic(() => import("./components/ASTDataflowEditor"), {
    ssr: false,
    loading: () => (
        <div className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-950">
            <div className="mb-4">
                <h2 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Dataflow Visualization</h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Loading visualization...
                </p>
            </div>
            <div className="overflow-auto rounded-3xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900 min-h-96 max-h-[600px] flex items-center justify-center">
                <div className="text-zinc-500 dark:text-zinc-400">Loading...</div>
            </div>
        </div>
    ),
});
*/

const EXAMPLE_CODE = `// Data sources
interface IDCardProps {
    firstName: string;
}

function IDCard(props: IDCardProps) {
    return <div style={ {border: '1px solid black'} }>
        <h3>ID Card</h3>
        <p>First name: <span>{props.firstName}</span></p>
    </div>;
}

function App() {
    return <div>
        <IDCard firstName="Babbage"></IDCard>
        <IDCard firstName="Ada"></IDCard>
    </div>;
}`;

export default function Home() {
    const [code, setCode] = useState(EXAMPLE_CODE);
    const [isClient, setIsClient] = useState(true);
    
    // Mark when we're on the client
    useEffect(() => {
        setIsClient(true);
    }, []);
    
    const { ast, state, error } = useMemo(() => {
        // Only parse on the client to avoid SSR hydration issues
        if (!isClient) {
            return { ast: null, state: null, error: null };
        }
        
        try {
            const parsedAst = parseCode(code);
            const dataflowState = buildDataflowState(parsedAst);
            return { ast: parsedAst, state: dataflowState, error: null };
        } catch (e) {
            return {
                ast: null,
                state: null,
                error: e instanceof Error ? e.message : String(e),
            };
        }
    }, [code, isClient]);

    return (
        <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex flex-1 w-full max-w-6xl flex-col items-center justify-start py-24 px-10 bg-white dark:bg-black sm:items-start">
                <Image
                    className="dark:invert mb-8"
                    src="/next.svg"
                    alt="Next.js logo"
                    width={100}
                    height={20}
                    priority
                />
                <div className="flex flex-col items-center gap-4 text-center sm:items-start sm:text-left w-full mb-8">
                    <h1 className="text-4xl font-bold tracking-tight text-black dark:text-zinc-50">
                        React Dataflow Visualizer
                    </h1>
                    <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400 max-w-2xl">
                        Visualize how props and data flow through your React components in real-time
                    </p>
                </div>

                {isClient && error && (
                    <div className="w-full mb-8">
                        <div className="rounded-3xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                            <h3 className="font-semibold text-red-900 dark:text-red-200 mb-2">Parse Error</h3>
                            <pre className="text-sm text-red-800 dark:text-red-300 overflow-auto whitespace-pre-wrap break-words">
                                {error}
                            </pre>
                        </div>
                    </div>
                )}

                <div className="w-full space-y-8">
                    <CodeEditor
                        code={code}
                        onChange={setCode}
                        onReset={() => setCode(EXAMPLE_CODE)}
                        exampleCode={EXAMPLE_CODE}
                    />

                    <ASTDataflowEditor state={state} exampleCode={EXAMPLE_CODE} />

                    {isClient && ast && !error && (
                        <details className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-950 group">
                            <summary className="cursor-pointer font-semibold text-zinc-950 dark:text-zinc-50 hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                                Advanced: View Parsed AST
                            </summary>
                            <pre className="mt-4 bg-zinc-100 dark:bg-zinc-800 p-4 rounded-lg overflow-x-auto text-xs text-zinc-800 dark:text-zinc-200 max-h-96 overflow-y-auto">
                                {JSON.stringify(ast, null, 2)}
                            </pre>
                        </details>
                    )}
                </div>

                <div className="flex flex-col gap-4 text-sm text-zinc-600 dark:text-zinc-400 mt-12 pt-8 border-t border-zinc-200 dark:border-zinc-800 w-full">
                    <p>
                        <strong>Tip:</strong> Edit the code above to see the dataflow graph update automatically. The visualizer analyzes React components and their props.
                    </p>
                    <p>
                        <strong>Components:</strong> Functions starting with capital letters are recognized as React components.
                    </p>
                    <p>
                        <strong>Props:</strong> Component parameters and JSX attributes are visualized as nodes and edges.
                    </p>
                </div>
            </main>
        </div>
    );
}
