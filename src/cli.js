import { Command } from "commander";
import { getConfig } from "./prompt.js";
import chalk from "chalk";
import { ExitPromptError } from "./lib/promptError.js";
import { generateProject } from "./core/generate.js";
import { getInstallCommand, getRunCommand } from "./core/pmadapter.js";

export async function cli(params) {
    
    const program = new Command();
    
    program
        .name('create-forge')
        .description('FProduction-grade scaffolding tool for React/Next.js projects')
        .version('0.1.0')
        .argument('[project-name]', 'Project directory name')
        .option('--bundler <bundler>', 'Bundler: vite or next')
        .option('--router <router>', 'Router: app or pages (Next.js only)')
        .option('--pm <pm>', 'Package manager: npm, pnpm, or yarn')
        .option('--language <language>', 'Language: typescript or javascript')
        .option('--folder-structure <structure>', 'Folder structure: modular or atomic')
        .option('--state-management <state>', 'State: zustand or redux')
        .option('--tanstack-query', 'Include Tanstack Query')
        .option('--no-tanstack-query', 'Exclude Tanstack Query')
        .option('--forms', 'Include React Hook Form + Zod')
        .option('--no-forms', 'Exclude React Hook Form + Zod')
        .option('--tailwind', 'Include Tailwind CSS')
        .option('--no-tailwind', 'Exclude Tailwind CSS')
        .option('--shadcn', 'Include shadcn/ui components')
        .option('--no-shadcn', 'Exclude shadcn/ui components')
        .parse(process.argv);

    const projectName = program.args[0];
    const options = program.opts();

    try {
        
        // Get config from flags and interactive prompts
        const config = await getConfig(projectName, options)

        // Print summary before scaffolding
        printConfigSummary(config)

        // Scaffold project (core files only for now - bundler/UI/state
        // templates land in Weeks 3-4)
        await generateProject(config);

        console.log(chalk.green.bold('\n✓ Project scaffolding ready!'));
        console.log(
            chalk.gray(
                `Next: cd ${config.projectName} && ${getInstallCommand(config.pm)} && ${getRunCommand(config.pm)} dev\n`
            )
        );

    } catch (error) {
       
        if (error instanceof ExitPromptError) {
            // Graceful exit for Ctrl-C or prompt errors
            console.log(chalk.yellow('\nSetup cancelled.'));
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
        if (config.bundler === 'next') {
            console.log(`  ${chalk.gray('Router')}           ${config.router}`);
        }
        console.log(`  ${chalk.gray('Language')}         ${config.language}`);
        console.log(`  ${chalk.gray('Package Manager')}  ${config.pm}`);
        console.log(`  ${chalk.gray('Folder Structure')} ${config.folderStructure}`);
        console.log(`  ${chalk.gray('State Management')} ${config.stateManagement}`);
        console.log(`  ${chalk.gray('React Query')}      ${config.tanstackQuery ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('React Hook Form')}  ${config.forms ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('Tailwind CSS')}     ${config.tailwind ? '✓' : '✗'}`);
        console.log(`  ${chalk.gray('shadcn/ui')}        ${config.shadcn ? '✓' : '✗'}`);
        console.log();
    }
    
}
