/**
 * @fileoverview Ensure functions with &#39;Async&#39; naming convention are awaited
 * @author Ian Wright
 */
"use strict";

//------------------------------------------------------------------------------
// Requirements
//------------------------------------------------------------------------------
const rule = require("../../src/async-await");
const RuleTester = require("eslint").RuleTester;

RuleTester.setDefaultConfig({
    parserOptions: {
        ecmaVersion: 8,
    },
});

//------------------------------------------------------------------------------
// Tests
//------------------------------------------------------------------------------
const ruleTester = new RuleTester();

const getError = (name, asyncMissing) =>
    asyncMissing ? `The call to '${name}' is missing an await` : `The call to '${name}' has an un-needed await`;

const ignoreVendor = [{ ignoreLibraries: ["vendor"] }];
const moduleOptions = { sourceType: "module" };

ruleTester.run("async-await", rule, {
    valid: [
        {
            code: 'import load from "vendor"; async function run() { await load(); }',
            parserOptions: moduleOptions,
            options: ignoreVendor,
        },
        {
            code: 'import { load as loadAsync } from "vendor"; loadAsync();',
            parserOptions: moduleOptions,
            options: ignoreVendor,
        },
        {
            code: 'import * as client from "vendor"; client.api.loadAsync();',
            parserOptions: moduleOptions,
            options: ignoreVendor,
        },
        {
            code: 'const { loadAsync } = require("vendor"); loadAsync();',
            options: ignoreVendor,
        },
        {
            code: `
                (iife = async function() {
                    await fooAsync();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    return fooAsync();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    return await fooAsync();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    foo();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    const result = await fooAsync();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    const result = foo();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    (await fooAsync()).doSomething();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    foo().doSomething();
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    const result = (await fooAsync()).x;
                })();`,
        },
        {
            code: `
                (iife = async function() {
                    const result = foo().x;
                })();`,
        },
        {
            code: `
            (iife = async function() {
                const result = (await fooAsync()).x.y.z().a.doSomething();
            })();`,
        },
        {
            code: `
            (iife = async function() {
                const result = await foo().x.y.z().a.doSomethingAsync();
            })();`,
        },
        {
            code: `
            (iife = async function() {
                const result = (await foo().x.y.zAsync()).a.doSomething();
            })();`,
        },
        {
            code: `
            (iife = async function() {
                await ngOnInit();
            })();
            `,
        },
    ],

    invalid: [
        {
            code: 'import loadAsync from "vendor"; loadAsync();',
            parserOptions: moduleOptions,
            errors: [{ message: getError("loadAsync", true), type: "CallExpression" }],
        },
        {
            code: 'import loadAsync from "vendor/other"; loadAsync();',
            parserOptions: moduleOptions,
            options: ignoreVendor,
            errors: [{ message: getError("loadAsync", true), type: "CallExpression" }],
        },
        {
            code: 'import client from "vendor"; function run(client) { client.loadAsync(); }',
            parserOptions: moduleOptions,
            options: ignoreVendor,
            errors: [{ message: getError("loadAsync", true), type: "CallExpression" }],
        },
        {
            code: 'function run(require) { const client = require("vendor"); client.loadAsync(); }',
            options: ignoreVendor,
            errors: [{ message: getError("loadAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    fooAsync();
                })();`,
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    fooAsync();
                    return;
                })();`,
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    await foo();
                })();`,
            errors: [{ message: getError("foo", false), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    await foo();
                    return;
                })();`,
            errors: [{ message: getError("foo", false), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = fooAsync();
                })();`,
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = await foo();
                })();`,
            errors: [{ message: getError("foo", false), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    (fooAsync()).doSomething();
                })();`,
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    fooAsync().doSomething();
                })();`, // accessing doSomething() too early / not async
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    await fooAsync().x();
                })();`,
            errors: [
                { message: getError("x", false), type: "CallExpression" },
                { message: getError("fooAsync", true), type: "CallExpression" },
            ],
        },
        {
            code: `
                (iife = async function() {
                    foo().doSomethingAsync();
                })();`,
            errors: [{ message: getError("doSomethingAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = (await foo()).x;
                })();`,
            errors: [{ message: getError("foo", false), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = (fooAsync()).x;
                })();`,
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = fooAsync().x;
                })();`,
            errors: [{ message: getError("fooAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = fooAsync().x();
                })();`,
            errors: [
                {
                    message: getError("fooAsync", true),
                    type: "CallExpression",
                },
            ],
        },
        {
            code: `
                (iife = async function() {
                    const result = foo().xAsync();
                })();`,
            errors: [
                {
                    message: getError("xAsync", true),
                    type: "CallExpression",
                },
            ],
        },
        {
            code: `
                (iife = async function() {
                    const result = (await foo()).x.y.zAsync().a.doSomething();
                })();`,
            errors: [
                { message: getError("zAsync", true), type: "CallExpression" },
                { message: getError("foo", false), type: "CallExpression" },
            ],
        },
        {
            code: `
                (iife = async function() {
                    const result = await foo().x.y.zAsync().a.doSomething();
                })();`,
            errors: [
                { message: getError("doSomething", false), type: "CallExpression" },
                { message: getError("zAsync", true), type: "CallExpression" },
            ],
        },
        {
            code: `
                (iife = async function() {
                    const result = foo().x.y.z().a.doSomethingAsync();
                })();`,
            errors: [{ message: getError("doSomethingAsync", true), type: "CallExpression" }],
        },
        {
            code: `
                (iife = async function() {
                    const result = await fooAsync().x.y.z().a.doSomething();
                })();`,
            errors: [
                { message: getError("doSomething", false), type: "CallExpression" },
                { message: getError("fooAsync", true), type: "CallExpression" },
            ],
        },
    ],
});
