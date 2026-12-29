import { confirm, input, select } from "@inquirer/prompts";
import { detectPM } from "./core/pmadapter.js";
import { ExitPromptError } from "./lib/promptError.js";
import { promptCrudEntities } from "./core/crudPrompts.js";

// Fixed addon bundle applied when the user picks "Recommended" setup instead
// of walking through every question. Folder structure and shadcn are
// deliberately excluded - those stay live prompts in both setup types.
const RECOMMENDED_DEFAULTS = {
    next: {
        router: 'app',
        language: 'typescript',
        stateManagement: 'zustand',
        apiClient: true,
        tanstackQuery: true,
        forms: true,
        tailwind: true,
    },
    vite: {
        language: 'typescript',
        stateManagement: 'zustand',
        apiClient: true,
        tanstackQuery: true,
        forms: true,
        tailwind: true,
    },
};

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

        // Setup type: Recommended (bundler-specific fixed bundle) vs Custom
        // (today's full question-by-question flow). Bundler-specific because
        // the recommended bundle differs between Next and Vite, so this has
        // to be resolved after the bundler question, before anything else.
        if (flags.recommended === undefined) {
            const setupType = await select({
                message: 'Setup type:',
                choices: [
                    { name: `Recommended (${config.bundler === 'next' ? 'Next.js' : 'Vite'} best-practice bundle)`, value: 'recommended' },
                    { name: 'Custom (choose every option)', value: 'custom' },
                ],
            });
            config.recommended = setupType === 'recommended';
        } else {
            config.recommended = flags.recommended;
        }

        const recommendedDefaults = RECOMMENDED_DEFAULTS[config.bundler];

        // Router (Next.js only, conditional)
        if(config.bundler === 'next'){
            if(flags.router){
                config.router = flags.router;
            }else if (config.recommended) {
                config.router = recommendedDefaults.router;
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
        } else if (config.recommended) {
            config.pm = detectedPM;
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
        } else if (config.recommended) {
            config.language = recommendedDefaults.language;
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
        } else if (config.recommended) {
            config.stateManagement = recommendedDefaults.stateManagement;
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
        if (flags.apiClient !== undefined) {
            config.apiClient = flags.apiClient;
        } else if (config.recommended) {
            config.apiClient = recommendedDefaults.apiClient;
        } else {
            config.apiClient = await confirm({
                message: 'Include API client (axios + interceptors)?',
                default: false,
            });
        }

        if (config.apiClient && config.stateManagement !== 'zustand') {
            if (flags.apiClient === undefined && !config.recommended) {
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
                // Flag-driven (or recommended-mode default conflicting with an
                // explicit --state-management override): no live prompt to
                // cascade through - force zustand silently, same convention
                // as shadcn -> tailwind below.
                config.stateManagement = 'zustand';
            }
        }

        // Optional features
        // flags.x is `undefined` when neither --x nor --no-x was passed (prompt),
        // and a real boolean when either was passed (respect it, no prompt).

        if (flags.tanstackQuery !== undefined) {
            config.tanstackQuery = flags.tanstackQuery;
        } else if (config.recommended) {
            config.tanstackQuery = recommendedDefaults.tanstackQuery;
        } else {
            config.tanstackQuery = await confirm({
                message: 'Include Tanstack Query?',
                default: false,
            });
        }

        if (flags.forms !== undefined) {
            config.forms = flags.forms;
        } else if (config.recommended) {
            config.forms = recommendedDefaults.forms;
        } else {
            config.forms = await confirm({
                message: 'Include React Hook Form + Zod?',
                default: false,
            });
        }

        if (flags.tailwind !== undefined) {
            config.tailwind = flags.tailwind;
        } else if (config.recommended) {
            config.tailwind = recommendedDefaults.tailwind;
        } else {
            config.tailwind = await confirm({
                message: 'Include Tailwind CSS?',
                default: true,
            });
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

        // CRUD entities (PLAN.md §7f/§7i) - asked last, once tanstackQuery/
        // apiClient/forms/shadcn are all finally resolved (including their
        // cascades above), since generated CRUD modules import all four
        // directly (crudFiles.js's assertRequiredAddons guard).
        config.crudEntities = [];
        const crudEligible = Boolean(
            config.tanstackQuery && config.apiClient && config.forms && config.shadcn
        );

        let wantsCrud;
        if (flags.crud !== undefined) {
            wantsCrud = flags.crud;
        } else if (!crudEligible) {
            // Never asked for CRUD and isn't eligible - skip silently rather
            // than surfacing an addon-requirement error for a feature the
            // user hasn't opted into.
            wantsCrud = false;
        } else {
            wantsCrud = await confirm({
                message: 'Add CRUD entities now?',
                default: false,
            });
        }

        if (wantsCrud) {
            if (!crudEligible) {
                throw new Error(
                    '--crud requires Tanstack Query, API client, React Hook Form, and shadcn/ui to all be enabled ' +
                        '(generated CRUD modules import all four directly).'
                );
            }
            config.crudEntities = await promptCrudEntities();
        }

        return config;

    } catch (error) {
        if (error instanceof ExitPromptError) throw error;
        throw error;
    }
}