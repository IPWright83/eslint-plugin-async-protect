/**
 * @fileoverview Ensure functions with 'Async' naming convention are awaited
 * @author Ian Wright
 */
"use strict";

const { ignoreAngularFunctionName } = require("./ignoreAngularFunctionName");

function findVariable(scope, name) {
    while (scope && !scope.set.has(name)) {
        scope = scope.upper;
    }
    return scope && scope.set.get(name);
}

function isIgnoredLibrary(callee, scope, libraries) {
    // Resolve the receiver, not a method's name, in the scope of this call.
    while (callee.type === "MemberExpression") {
        callee = callee.object;
    }
    if (callee.type !== "Identifier") return false;

    const variable = findVariable(scope, callee.name);
    const def = variable?.defs[0];
    if (def?.type === "ImportBinding") {
        return libraries.includes(def.parent.source.value);
    }
    if (def?.type !== "Variable" || def.kind !== "const") return false;

    const init = def.node.init;
    return init?.type === "CallExpression" &&
        init.callee.name === "require" &&
        init.arguments.length === 1 &&
        init.arguments[0].type === "Literal" &&
        libraries.includes(init.arguments[0].value) &&
        !findVariable(variable.scope, "require")?.defs.length;
}

module.exports = {
    type: "suggestion",
    meta: {
        schema: [{
            type: "object",
            properties: {
                ignoreLibraries: { type: "array", items: { type: "string" }, uniqueItems: true },
            },
            additionalProperties: false,
        }],
        docs: {
            description: "enforce functions with 'Async' naming convention are awaited",
            category: "Possible Errors",
            recommended: true,
            url: "",
        },
    },

    create: function (context) {
        const ignoreLibraries = context.options[0]?.ignoreLibraries || [];
        const MISSING_AWAIT = "The call to '{{name}}' is missing an await";
        const EXTRA_AWAIT = "The call to '{{name}}' has an un-needed await";

        const endsWithAsync = (name) => name.endsWith("Async");

        const getName = (node) => {
            switch (node.type) {
                case "CallExpression": {
                    return getName(node.callee);
                }

                case "MemberExpression":
                    return getName(node.property);

                case "Identifier":
                    return { node, name: node.name };
            }

            return null;
        };

        // Has the call been awaited?
        const isAwaited = (node) => {
            // Immediate parent is Await so it's async
            return node.parent.type === "AwaitExpression";
        };

        const isReturned = (node) => {
            // Immediate parent is "return" so we are returning
            return node.parent.type === "ReturnStatement";
        };

        const CallExpression = (node) => {
            // Grab the IdentifierNode. If this isn't a pattern
            // we know about just abort
            const idNode = getName(node);
            if (!idNode) {
                return;
            }

            // Were async functions called with an await?
            const calledWithAwait = isAwaited(node);
            const calledWithReturn = isReturned(node);
            const nameEndsWithAsync = endsWithAsync(idNode.name);

            // Skip the rule if this looks like an angular lifecycle event
            if (ignoreAngularFunctionName(idNode.name)) {
                return;
            }

            if (ignoreLibraries.length && isIgnoredLibrary(node.callee, context.getScope(), ignoreLibraries)) {
                return;
            }

            if (nameEndsWithAsync && !calledWithAwait && !calledWithReturn) {
                context.report({
                    node: node,
                    message: MISSING_AWAIT,
                    data: { name: idNode.name },
                });
            }

            if (!nameEndsWithAsync && calledWithAwait) {
                context.report({
                    node: node,
                    message: EXTRA_AWAIT,
                    data: { name: idNode.name },
                });
            }
        };

        return {
            CallExpression,
        };
    },
};
