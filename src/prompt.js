import { confirm, input, select } from "@inquirer/prompts";
import { detectPM } from "./core/pmadapter.js";
import { ExitPromptError } from "./lib/promptError.js";

export async function getConfig(projectName, flags) {
    const config = {};
    const detectedPM = detectPM();

    try {

        // Project Name
        if(!projectName){
            config.projectName = await input({
                message: 'Project Name: ',
                default: 'my-forge-app'
            })
        }else{
            config.projectName = projectName
        }

        // Bundler
        if(flags.bundler){
            config.bundler = flags.bundler;
        }else{
            config.bundler = await select({
                message: 'Choose a bundler: ',
                choices: [
                    {name: 'Vite',  value: 'vite'},
                    {name: 'Next.js', value: 'next'}
                ]
            })
        }

        // Router (Next.js only, conditional)
        if(config.bundler === 'next'){
            if(flags.router){
                config.router = flags.router;
            }else{
                config.router = await select({
                    message: 'Choose A Router',
                    choices: [
                        {name: 'App Router', value: 'app'},
                        {name: 'Page Router', value: 'pages'}
                    ],
                });
            }
        }else{
            config.router = 'app'
        }

        // Package Manager
        if (flags.pm) {
            config.pm = flags.pm;
        } else {
            config.pm = await select({
                message: 'Choose a package manager:',
                choices: [
                    { name: 'npm', value: 'npm' },
                    { name: 'pnpm', value: 'pnpm' },
                    { name: 'yarn', value: 'yarn' },
                ],
                default: detectedPM,
            });
        }

        // Language
        if (flags.language) {
            config.language = flags.language;
        } else {
            config.language = await select({
                message: 'Choose a language:',
                choices: [
                { name: 'TypeScript', value: 'typescript' },
                { name: 'JavaScript', value: 'javascript' },
                ],
            });
        }

        // Folder structure
        if (flags.folderStructure) {
            config.folderStructure = flags.folderStructure;
        } else {
            config.folderStructure = await select({
                message: 'Choose folder structure:',
                choices: [
                { name: 'Modular (feature-based)', value: 'modular' },
                { name: 'Atomic (design-system)', value: 'atomic' },
                ],
            });
        }

        // State management
        if (flags.stateManagement) {
            config.stateManagement = flags.stateManagement;
        } else {
            config.stateManagement = await select({
                message: 'Choose state management:',
                choices: [
                { name: 'Zustand', value: 'zustand' },
                // { name: 'Redux Toolkit', value: 'redux' },
                { name: 'None', value: 'none' },
                ],
            });
        }

        // API client (axios + interceptors) - asked unconditionally, regardless
        // of the stateManagement answer above. It hard-requires Zustand (the
        // refresh interceptor calls useAuthStore.getState().clearUser()), so
        // agreeing here can override the stateManagement choice - see cascade
        // below. See PLAN.md §7c for the full locked design.
        if (flags.apiClient === undefined) {
            config.apiClient = await confirm({
                message: 'Include API client (axios + interceptors)?',
                default: false,
            });
        } else {
            config.apiClient = flags.apiClient;
        }

        if (config.apiClient && config.stateManagement !== 'zustand') {
            if (flags.apiClient === undefined) {
                // Interactive: the question above was just answered live, so
                // cascade through an explicit second confirm rather than
                // silently switching state management libraries underneath
                // whatever the user picked.
                const acceptsZustand = await confirm({
                    message: 'API client requires Zustand for auth state - switch state management to Zustand?',
                    default: true,
                });
                if (acceptsZustand) {
                    config.stateManagement = 'zustand';
                } else {
                    config.apiClient = false;
                }
            } else {
                // Flag-driven: --api-client was passed explicitly with no live
                // prompt to cascade through - force zustand silently, same
                // convention as shadcn -> tailwind below.
                config.stateManagement = 'zustand';
            }
        }

        // Optional features
        // flags.x is `undefined` when neither --x nor --no-x was passed (prompt),
        // and a real boolean when either was passed (respect it, no prompt).

        if (flags.tanstackQuery === undefined) {
            config.tanstackQuery = await confirm({
                message: 'Include Tanstack Query?',
                default: false,
            });
        } else {
            config.tanstackQuery = flags.tanstackQuery;
        }

        if (flags.forms === undefined) {
            config.forms = await confirm({
                message: 'Include React Hook Form + Zod?',
                default: false,
            });
        } else {
            config.forms = flags.forms;
        }

        if (flags.tailwind === undefined) {
            config.tailwind = await confirm({
                message: 'Include Tailwind CSS?',
                default: true,
            });
        } else {
            config.tailwind = flags.tailwind;
        }

        if (flags.shadcn === undefined) {
            config.shadcn = await confirm({
                message: 'Include shadcn/ui components?',
                default: false,
            });
        } else {
            config.shadcn = flags.shadcn;
        }

        // shadcn components are styled entirely with Tailwind utility classes
        // and CSS variables - they render unstyled without it, so it's implied.
        if (config.shadcn) {
            config.tailwind = true;
        }

        return config;

    } catch (error) {
        if (error instanceof ExitPromptError) throw error;
        throw error;
    }
}