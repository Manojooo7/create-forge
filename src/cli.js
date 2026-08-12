import { Command } from "commander";
import { getConfig } from "./prompt.js";
import chalk from "chalk";
import { ExitPromptError } from "./lib/promptError.js";
import { generateProject } from "./core/generate.js";
import { installDependencies } from "./core/installer.js";
import { getInstallCommand, getRunCommand } from "./core/pmadapter.js";
import { addCrudEntity } from "./core/addCrud.js";

export async function cli() {

    const program = new Command();

    program
        .name('create-forge')
        .description('Production-grade scaffolding tool for React/Next.js projects')
        .version('0.1.0');

    // Post-scaffold: add a CRUD module to an already-scaffolded project
    // (PLAN.md §7f/§7j) - reads .create-forge.json, prompts only for the
    // named entity's fields. A sibling command to the default scaffold
    // action below, not a flag on it - Commander dispatches to this action
    // when the first positional argument matches "add:crud" exactly, and
    // falls through to the default (project-name) action otherwise.
    program
        .command('add:crud <entity>')
        .description('Add a CRUD module to an already-scaffolded create-forge project (interactive field prompts)')
        .action(async (entityName) => {
            try {
                const result = await addCrudEntity(process.cwd(), entityName);
                console.log(chalk.green.bold(`\n✓ CRUD module for "${result.entityName}" added.`));
                if (result.reactTableAdded) {
                    console.log(
                        chalk.yellow(
                            `\n@tanstack/react-table was added to package.json - run ${getInstallCommand(result.packageManager)} to install it.\n`
                        )
                    );
                }
                if (result.routerInstructions) {
                    console.log(chalk.yellow(`\n${result.routerInstructions}\n`));
                }
            } catch (error) {
                reportFatalError(error, 'Cancelled.');
            }
        });

    program
        .argument('[project-name]', 'Project directory name')
        .option('--bundler <bundler>', 'Bundler: vite or next')
        .option('--recommended', 'Use the recommended addon bundle for the chosen bundler')
        .option('--no-recommended', 'Use full custom step-by-step setup')
        .option('--router <router>', 'Router: app or pages (Next.js only)')
        .option('--pm <pm>', 'Package manager: npm, pnpm, or yarn')
        .option('--language <language>', 'Language: typescript or javascript')
        .option('--folder-structure <structure>', 'Folder structure: modular or atomic')
        .option('--state-management <state>', 'State: zustand or redux')
        .option('--api-client', 'Include API client (axios + interceptors); requires zustand')
        .option('--no-api-client', 'Exclude API client')
        .option('--tanstack-query', 'Include Tanstack Query')
        .option('--no-tanstack-query', 'Exclude Tanstack Query')
        .option('--forms', 'Include React Hook Form + Zod')
        .option('--no-forms', 'Exclude React Hook Form + Zod')
        .option('--tailwind', 'Include Tailwind CSS')
        .option('--no-tailwind', 'Exclude Tailwind CSS')
        .option('--shadcn', 'Include shadcn/ui components')
        .option('--no-shadcn', 'Exclude shadcn/ui components')
        .option('--crud', 'Add CRUD entities (interactive prompts); requires tanstack-query, api-client, forms, and shadcn')
        .option('--no-crud', 'Skip CRUD entity setup')
        .action(async (projectName, options) => {
            try {

                // Get config from flags and interactive prompts
                const config = await getConfig(projectName, options)

                // Print summary before scaffolding
                printConfigSummary(config)

                // Scaffold project
                const projectRoot = await generateProject(config);

                console.log(chalk.green.bold('\n✓ Project scaffolding ready!'));

                let installSucceeded = true;
                try {
                    await installDependencies(projectRoot, config.pm);
                } catch {
                    installSucceeded = false;
                }

                if (installSucceeded) {
                    console.log(chalk.gray(`\nNext: cd ${config.projectName} && ${getRunCommand(config.pm)} dev\n`));
                } else {
                    console.log(
                        chalk.yellow(
                            `\nYou can install manually: cd ${config.projectName} && ${getInstallCommand(config.pm)} && ${getRunCommand(config.pm)} dev\n`
                        )
                    );
                }

            } catch (error) {
                reportFatalError(error, 'Setup cancelled.');
            }
        });

    await program.parseAsync(process.argv);

    function reportFatalError(error, cancelledMessage) {
        if (error instanceof ExitPromptError) {
            // Graceful exit for Ctrl-C or prompt errors
            console.log(chalk.yellow(`\n${cancelledMessage}`));
            process.exit(0);
        }

        // Other errors
        console.error(chalk.red.bold('✗ Error:'), error.message);
        process.exit(1);
    }

    function printConfigSummary(config) {
        console.log(chalk.blue.bold('\n📋 Project Configuration Summary:\n'));
        console.log(`  ${chalk.gray('Project Name')}     ${config.projectName}`);
        console.log(`  ${chalk.gray('Bundler')}          ${config.bundler}`);
        console.log(`  ${chalk.gray('Setup Type')}       ${config.recommended ? 'Recommended' : 'Custom'}`);
        if (config.bundler === 'next') {
            console.log(`  ${chalk.gray('Router')}           ${config.router}`);
        }
        console.log(`  ${chalk.gray('Language')}         ${config.language}`);
        console.log(`  ${chalk.gray('Package Manager')}  ${config.pm}`);
        console.log(`  ${chalk.gray('Folder Structure')} ${config.folderStructure}`);
        console.log(`  ${chalk.gray('State Management')} ${config.stateManagement}`);
        console.log(`  ${chalk.gray('API Client')}       ${config.apiClient ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('React Query')}      ${config.tanstackQuery ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('React Hook Form')}  ${config.forms ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('Tailwind CSS')}     ${config.tailwind ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('shadcn/ui')}        ${config.shadcn ? '✓' : '✗'}`);
        if (config.crudEntities?.length) {
            console.log(
                `  ${chalk.gray('CRUD Entities')}     ${config.crudEntities.map((e) => e.name).join(', ')} (${config.crudEntities.length})`
            );
        }
        console.log();
    }

}
