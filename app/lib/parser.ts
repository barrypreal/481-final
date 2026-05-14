/* eslint-disable @typescript-eslint/no-explicit-any */
import * as babelParser from "@babel/parser";


export type DataflowState = {
    focus: null;
    nodes: Record<string, any>;
    edges: Record<string, any>;
};

export function parseCode(code: string) {
    return babelParser.parse(code, {
        plugins: ["jsx", "typescript"],
        sourceType: "module",
    });
}


function extractComponents(ast: any) {
    let components = new Map<string, string[]>();
    let dataSources = new Map<string, [{name: any, value: string }]>();
    let propInterfaces = new Map<string, string[]>();
    //const programBody = ast?.program?.body ?? [];

    if (ast === null || ast === undefined) {
        return {components, dataSources, propInterfaces};
    }

    if (Array.isArray(ast) === false) {
        let arr = [ast];
        ast = arr;
    }


    for (const node of ast) {
        
        if (node.child) {
            const recur = extractComponents(node.child);
            let mergedComp = new Map([...recur.components, ...components])
            components = mergedComp
            let mergedData = new Map([...recur.dataSources, ...dataSources])
            dataSources = mergedData
            let mergedProp = new Map([...recur.propInterfaces, ...propInterfaces])
            propInterfaces = mergedProp
        }
            
        if (node.body != null) {
            const recur = extractComponents(node.body);
            let mergedComp = new Map([...recur.components, ...components])
            components = mergedComp
            let mergedData = new Map([...recur.dataSources, ...dataSources])
            dataSources = mergedData
            let mergedProp = new Map([...recur.propInterfaces, ...propInterfaces])
            propInterfaces = mergedProp
        }
        
        if (node.params != null) {
            const recur = extractComponents(node.parans);
            let mergedComp = new Map([...recur.components, ...components])
            components = mergedComp
            let mergedData = new Map([...recur.dataSources, ...dataSources])
            dataSources = mergedData
            let mergedProp = new Map([...recur.propInterfaces, ...propInterfaces])
            propInterfaces = mergedProp
        }
        if (node.argument != null) { // i am under no illusion that this isnt a dogshit way of going about this but i am burning out and need this done
            const recur = extractComponents(node.argument);
            let mergedComp = new Map([...recur.components, ...components])
            components = mergedComp
            let mergedData = new Map([...recur.dataSources, ...dataSources])
            dataSources = mergedData
            let mergedProp = new Map([...recur.propInterfaces, ...propInterfaces])
            propInterfaces = mergedProp
        }
        if (node.children != null) {
            const recur = extractComponents(node.children);
            let mergedComp = new Map([...recur.components, ...components])
            components = mergedComp
            let mergedData = new Map([...recur.dataSources, ...dataSources])
            dataSources = mergedData
            let mergedProp = new Map([...recur.propInterfaces, ...propInterfaces])
            propInterfaces = mergedProp
        }
            



        if (node.type === 'JSXElement' && (node.children.length === 0)) {
            var curr_node = node.openingElement;

            var iter = 0
            var found_type = curr_node.name.name;

            var found_attributes = curr_node.attributes;
            
            while (found_type + String(iter) in dataSources) {
                iter++;
            }

            found_type = found_type + String(iter)
            

            for (var attr of found_attributes) {
                const propName = attr.name.name;
                const valueNode = attr.value.value;

                dataSources.set(found_type, [{name: propName, value: valueNode}]);
            }

        }
        
        if (node.type === 'FunctionDeclaration' && node.params.length > 0) {
            if () {
                var param_names: string[] = []=

                
                for (attr of node.params) {
                    param_names.push(attr.typeAnnotation.typeAnnotation.typeName.name)
                }

                components.set(node.id.name, param_names)
            }
            
        }


        if (node.type === "TSInterfaceDeclaration") {
            var param_names: string[] = []

            for (attr of node.body.body) {
                param_names.push(attr.key.name)
            }

            propInterfaces.set(node.id.name, param_names)
        }
    }

    return { components, dataSources, propInterfaces };
}



export function buildDataflowState(ast: any): DataflowState {
    const { components, dataSources, propInterfaces } = extractComponents(ast.program.body); // fix extractcomponents

    // Track nodes and their I/O
    const nodes = new Map<string, any>();
    const edges = new Map<string, {source:{ id: string, output: string }, target: { id: string, input: string }}>()

    // Add data source nodes
    let source_list = dataSources.entries();

    var tracking_num = 0
    var line_tracker = 0

    for (let [source, values] of dataSources.entries()) {

            nodes.set("thing" + tracking_num, {
                id: source,
                kind: "source",
                position: { x: 0, y: 0 },
                inputs: {},
                outputs: { values },
                label: `📊 ${source}\n[outputs: ${source}]`,})

            tracking_num++;
        }; 
        

    // Add component nodes
    for (let [source, value] of components.entries()) { // each call for IDCard within App should be a node
        nodes.set("thing" + tracking_num, {
            id: source,
            kind: "function",
            position: { x: 0, y: 0 },
            inputs: {value},
            outputs: {},
            label: `${source}`,
        });
        tracking_num++;
    }

    // Add interface nodes
    for (let [source, value] of propInterfaces.entries()) { // each call for IDCard within App should be a node
        nodes.set("thing" + tracking_num, {
            id: source,
            kind: "prop",
            position: { x: 0, y: 0 },
            inputs: {value},
            outputs: source,
            label: `${source}`,
        });
        tracking_num++;
    }


    for (let [key, value] of nodes.entries()){
        if (value.kind === "prop") { // if the node is a prop
            for (let [otherK, otherV] of nodes.entries()){ // get all other nodes by source (id) and node itself
                if (otherV.kind === "source") { // if the other node is a source type
                    for (let otherOut of otherV.outputs.values) {
                        for (let valIn of value.inputs.value) { // check all possible outs of the source
                            if (valIn === otherOut.name) { // if the source out matches the prop type
                                
                                var outId = otherK;
                                var outVal = otherOut;
                                var inId = key;
                                var inVal = valIn;
                                edges.set("edge" + line_tracker,
                                    {source: {id: outId, output: outVal}, target: {id: inId, input: inVal}});

                                line_tracker++;
                                
                            }
                        }
                    }
                }
            }
        }
        else if (value.kind === "function") {
            for (let [otherK, otherV] of nodes.entries()){ 
                if (otherV.kind === "prop") {
                    for (let inp of value.inputs.value) {
                        if (inp === otherV.outputs) {
                            
                            var outId = otherK;
                            var outVal = otherV.outputs;
                            var inId = key;
                            var inVal = inp;
                            edges.set("edge" + line_tracker,
                                {source: {id: outId, output: outVal}, target: {id: inId, input: inVal}});

                            line_tracker++;
                        }
                    }
                }
            }
        }
    }
    

    /*
    // Track edges and outputs from components
    let edgeId = 0;
    const componentOutputValues = new Map<string, Set<string>>();


    for (const [sourceName, component] of components.entries()) {
        const outputValues = new Set<string>();

        walkAst(component.node.body, (node) => {
            if (node.type === "JSXElement") {
                const targetName = resolveJSXName(node.openingElement);
                if (isComponentName(targetName)) {
                    for (const attr of node.openingElement.attributes ?? []) {
                        if (attr.type === "JSXAttribute" && attr.name?.name) {
                            const propName = attr.name.name;
                            const valueNode = attr.value;
                            const displayValue = valueNode?.expression?.name ?? valueNode?.value ?? String(valueNode?.expression);

                            outputValues.add(displayValue);

                            // Create edge from source to target
                            const eid = `edge_${edgeId++}`;
                            edges[eid] = {
                                id: eid,
                                source: { id: sourceName, output: displayValue },
                                target: { id: targetName, input: propName },
                            };

                            // Add input to target component
                            if (!nodes[targetName]) {
                                nodes[targetName] = {
                                    id: targetName,
                                    kind: "component",
                                    position: { x: 0, y: 0 },
                                    inputs: {},
                                    outputs: {},
                                    label: targetName,
                                };
                            }
                            nodes[targetName].inputs[propName] = null;

                            // Add output to source component
                            nodes[sourceName].outputs[displayValue] = [];

                            // If value is a data source, create edge from data source
                            if (dataSources.has(displayValue)) {
                                const dsEdgeId = `edge_${edgeId++}`;
                                edges[dsEdgeId] = {
                                    id: dsEdgeId,
                                    source: { id: displayValue, output: displayValue },
                                    target: { id: sourceName, input: displayValue },
                                };
                                nodes[sourceName].inputs[displayValue] = null;
                            }
                        }
                    }
                }
            }
        });

        componentOutputValues.set(sourceName, outputValues);
    }

    // Update labels for components
    for (const [compName, outputValues] of componentOutputValues.entries()) {
        const inputs = Object.keys(nodes[compName].inputs);
        const outputs = Object.keys(nodes[compName].outputs);
        const inputsList = inputs.length > 0 ? inputs.join(", ") : "—";
        const outputsList = outputs.length > 0 ? outputs.join(", ") : "—";

        if (inputs.length === 0) {
            // Component with no inputs (like App)
            nodes[compName].label = `${compName}\n[outputs: ${outputsList}]`;
        } else {
            nodes[compName].label = `${compName}\n[inputs: ${inputsList}]\n[outputs: ${outputsList}]`;
        }
    }
    */

    // Calculate positions based on topological order
    /*
    const incoming = new Map<string, Set<string>>();
    const outgoing = new Map<string, Set<string>>();
    const order = Object.keys(nodes);

    for (const name of order) {
        incoming.set(name, new Set());
        outgoing.set(name, new Set());
    }

    Object.values(edges).forEach((edge: any) => {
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

    const xSpacing = 16;
    const ySpacing = 8;
    */
    /*
    Array.from(levelGroups.entries())
        .sort((a, b) => a[0] - b[0])
        .forEach(([level, names]) => {
            names.sort();
            names.forEach((name, index) => {
                nodes.forEach((nodeName, value) => {

                    if (nodeName == name) {
                        nodeName.position = { x: level * xSpacing, y: index * ySpacing };
                    }
                })
            });
        });
        */

    return {
        focus: null,
        nodes,
        edges,
    };
}
