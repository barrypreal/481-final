import * as parser from "@babel/parser";
import * as files from "node:fs";
import * as path from "node:path";

export type DataflowState = {
    focus: null;
    nodes: Record<string, any>;
    edges: Record<string, any>;
};

export function parseCode(code: string) {
    return parser.parse(code, {
        plugins: ["jsx", "typescript"],
        sourceType: "module",
    });
}

export function getExampleCode() {
    const filePath = path.join(process.cwd(), "ast stuff", "example.tsx");
    return files.readFileSync(filePath, "utf-8");
}

function isComponentName(name: unknown): name is string {
    return typeof name === "string" && /^[A-Z]/.test(name);
}

function resolveJSXName(element: any): string | null {
    if (!element || !element.name) return null;
    const name = element.name;
    if (name.type === "JSXIdentifier") return name.name;
    if (name.type === "JSXMemberExpression") {
        const objectName = name.object?.name;
        const propertyName = name.property?.name;
        return objectName && propertyName ? `${objectName}.${propertyName}` : null;
    }
    return null;
}

function walkAst(node: any, callback: (node: any) => void) {
    if (!node || typeof node !== "object") return;
    callback(node);
    for (const key of Object.keys(node)) {
        const child = node[key];
        if (Array.isArray(child)) {
            child.forEach((item) => walkAst(item, callback));
        } else if (child && typeof child === "object") {
            walkAst(child, callback);
        }
    }
}

function extractComponents(ast: any) {
    const components = new Map<string, { node: any; props: string[] }>();
    const dataSources = new Set<string>();
    const propInterfaces = new Map<string, string[]>();
    const programBody = ast?.program?.body ?? [];

    for (const node of programBody) {
        if (node.type === "FunctionDeclaration" && node.id && isComponentName(node.id.name)) {
            const props = (node.params ?? [])
                .map((param: any) => (param.type === "Identifier" ? param.name : null))
                .filter(Boolean);
            components.set(node.id.name, { node, props });
        }

        if (node.type === "VariableDeclaration") {
            for (const declaration of node.declarations ?? []) {
                const id = declaration.id;
                const init = declaration.init;
                if (id?.type === "Identifier") {
                    if (!isComponentName(id.name) && init) {
                        dataSources.add(id.name);
                    } else if (isComponentName(id.name) && init) {
                        const props = (init.params ?? [])
                            .map((param: any) => (param.type === "Identifier" ? param.name : null))
                            .filter(Boolean);
                        components.set(id.name, { node: init, props });
                    }
                }
            }
        }

        if (node.type === "TSInterfaceDeclaration" && node.id && node.id.name.endsWith("Props")) {
            const propNames = (node.body?.body ?? [])
                .map((member: any) => member.key?.name)
                .filter(Boolean);
            propInterfaces.set(node.id.name, propNames);
        }
    }

    return { components, dataSources, propInterfaces };
}

export function buildDataflowState(ast: any): DataflowState {
    const { components, dataSources, propInterfaces } = extractComponents(ast);
    const inputsByComponent = new Map<string, Set<string>>();
    const outputsByComponent = new Map<string, Set<string>>();
    const edges: Record<string, any> = {};

    for (const [name, component] of components.entries()) {
        inputsByComponent.set(name, new Set(component.props));
        outputsByComponent.set(name, new Set());
    }

    for (const source of dataSources) {
        inputsByComponent.set(source, new Set());
        outputsByComponent.set(source, new Set());
    }

    for (const [ifaceName, props] of propInterfaces.entries()) {
        inputsByComponent.set(ifaceName, new Set(props));
        outputsByComponent.set(ifaceName, new Set(props));
    }

    let edgeId = 0;

    for (const [sourceName, component] of components.entries()) {
        walkAst(component.node.body, (node) => {
            if (node.type === "JSXElement") {
                const targetName = resolveJSXName(node.openingElement);
                if (isComponentName(targetName) && targetName !== sourceName) {
                    for (const attr of node.openingElement.attributes ?? []) {
                        if (attr.type === "JSXAttribute" && attr.name?.name) {
                            const propName = attr.name.name;
                            const valueNode = attr.value;
                            const valueId = valueNode?.expression?.name ?? valueNode?.value;

                            outputsByComponent.get(sourceName)?.add(propName);
                            if (!inputsByComponent.has(targetName)) {
                                inputsByComponent.set(targetName, new Set());
                                outputsByComponent.set(targetName, new Set());
                            }
                            inputsByComponent.get(targetName)?.add(propName);

                            const eid = `edge_${edgeId++}`;
                            edges[eid] = {
                                id: eid,
                                source: { id: sourceName, output: propName },
                                target: { id: targetName, input: propName },
                            };

                            if (valueId && dataSources.has(valueId)) {
                                const dsEdgeId = `edge_${edgeId++}`;
                                edges[dsEdgeId] = {
                                    id: dsEdgeId,
                                    source: { id: valueId, output: valueId },
                                    target: { id: sourceName, input: valueId },
                                };
                                outputsByComponent.get(valueId)?.add(valueId);
                                inputsByComponent.get(sourceName)?.add(valueId);
                            }
                        }
                    }
                }
            }
        });
    }

    for (const [componentName, component] of components.entries()) {
        for (const [propIfaceName, propNames] of propInterfaces.entries()) {
            const receiverName = propIfaceName.replace("Props", "");
            if (receiverName === componentName) {
                for (const prop of propNames) {
                    const eid = `edge_${edgeId++}`;
                    edges[eid] = {
                        id: eid,
                        source: { id: propIfaceName, output: prop },
                        target: { id: componentName, input: prop },
                    };
                    outputsByComponent.get(propIfaceName)?.add(prop);
                }
            }
        }
    }

    const nodeNames = new Set<string>([
        ...components.keys(),
        ...dataSources,
        ...propInterfaces.keys(),
        ...Object.values(edges).map((edge) => edge.target.id),
    ]);
    const order = Array.from(nodeNames);
    const incoming = new Map<string, Set<string>>();
    const outgoing = new Map<string, Set<string>>();

    for (const name of order) {
        incoming.set(name, new Set());
        outgoing.set(name, new Set());
    }

    Object.values(edges).forEach((edge) => {
        incoming.get(edge.target.id)?.add(edge.source.id);
        outgoing.get(edge.source.id)?.add(edge.target.id);
    });

    const depth = new Map<string, number>();
    const queue: string[] = [];

    for (const name of order) {
        if ((incoming.get(name)?.size ?? 0) === 0) {
            depth.set(name, 0);
            queue.push(name);
        }
    }

    for (const name of order) {
        if (!depth.has(name)) {
            depth.set(name, 0);
            queue.push(name);
        }
    }

    while (queue.length) {
        const current = queue.shift()!;
        const currentDepth = depth.get(current) ?? 0;
        for (const child of outgoing.get(current) ?? []) {
            const nextDepth = currentDepth + 1;
            const existingDepth = depth.get(child) ?? 0;
            if (nextDepth > existingDepth) {
                depth.set(child, nextDepth);
                queue.push(child);
            }
        }
    }

    const levelGroups = new Map<number, string[]>();
    order.forEach((name) => {
        const level = depth.get(name) ?? 0;
        if (!levelGroups.has(level)) {
            levelGroups.set(level, []);
        }
        levelGroups.get(level)!.push(name);
    });

    const positions = new Map<string, { x: number; y: number }>();
    const xSpacing = 16;
    const ySpacing = 8;

    Array.from(levelGroups.entries())
        .sort((a, b) => a[0] - b[0])
        .forEach(([level, names]) => {
            names.sort();
            names.forEach((name, index) => {
                positions.set(name, { x: level * xSpacing, y: index * ySpacing });
            });
        });

    const nodes: Record<string, any> = {};
    for (const name of order) {
        const inputs = Array.from(inputsByComponent.get(name) ?? []).reduce((acc, prop) => {
            acc[prop] = null;
            return acc;
        }, {} as Record<string, null>);
        const outputs = Array.from(outputsByComponent.get(name) ?? []).reduce((acc, prop) => {
            acc[prop] = [];
            return acc;
        }, {} as Record<string, any[]>);

        const position = positions.get(name) ?? { x: 0, y: 0 };
        const inputsList = Object.keys(inputs).length > 0 ? Object.keys(inputs).join(", ") : "—";
        const outputsList = Object.keys(outputs).length > 0 ? Object.keys(outputs).join(", ") : "—";
        
        let nodeType = "component";
        let displayName = name;
        if (dataSources.has(name)) {
            nodeType = "dataSource";
            displayName = `📊 ${name}`;
        } else if (propInterfaces.has(name)) {
            nodeType = "interface";
            displayName = `⚙️ ${name}`;
        }
        
        nodes[name] = {
            id: name,
            kind: "component",
            position,
            inputs,
            outputs,
            nodeType,
            label: `${displayName}\n[inputs: ${inputsList}]\n[outputs: ${outputsList}]`,
        };
    }

    return {
        focus: null,
        nodes,
        edges,
    };
}
