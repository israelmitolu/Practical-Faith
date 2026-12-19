# Contributing to Practical Faith

Thank you for your interest in contributing to Practical Faith! This document provides guidelines and instructions for contributing to this project. We appreciate your help in making this application better for everyone.

## Table of Contents

- [Contributing to Practical Faith](#contributing-to-practical-faith)
  - [Table of Contents](#table-of-contents)
  - [Code of Conduct](#code-of-conduct)
  - [Getting Started](#getting-started)
  - [Development Workflow](#development-workflow)
  - [Code Style Guide](#code-style-guide)
    - [TypeScript Guidelines](#typescript-guidelines)
    - [React Guidelines](#react-guidelines)
  - [Commit Message Guidelines](#commit-message-guidelines)
  - [Pull Request Process](#pull-request-process)
  - [Scripture](#scripture)
  - [Documentation](#documentation)
  - [Testing](#testing)
  - [Questions and Support](#questions-and-support)

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct. Please be respectful and considerate of others.

## Getting Started

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/your-username/Practical-Faith.git
   ```
3. Create a new branch for your feature:
   ```bash
   git checkout -b feature/your-feature-name
   ```
4. Install dependencies:
   ```bash
   pnpm install
   ```
5. Start the development server:
   ```bash
   pnpm dev
   ```

## Development Workflow

1. Always work on a feature branch
2. Branch from `master` and keep up to date with it
3. Write clear, descriptive commit messages
4. Test your changes thoroughly
5. Submit a pull request when ready

## Code Style Guide

- Follow TypeScript best practices
- Use meaningful variable and function names
- Keep functions small and focused
- Add appropriate comments and documentation
- Follow the existing code style in the project
- Run `pnpm lint` before you push

### TypeScript Guidelines

- Use strict type checking
- Avoid `any` type
- Use interfaces for object types
- Add proper type annotations for functions and variables

### React Guidelines

- Use functional components with hooks
- Follow React best practices
- Keep components small and focused
- Use proper prop types
- Implement proper error boundaries

## Commit Message Guidelines

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types:

- feat: New feature
- fix: Bug fix
- docs: Documentation changes
- style: Code style changes
- refactor: Code refactoring
- test: Test-related changes
- chore: Maintenance tasks

## Pull Request Process

1. Ensure your PR addresses a single issue or feature
2. Update the README.md with details of changes if needed
3. Include screenshots or GIFs for UI changes
4. Ensure all tests pass
5. Request review from maintainers

## Scripture

To suggest a verse, open a Scripture issue. To add one yourself, see
[Adding a verse](docs/DEVELOPMENT.md#adding-a-verse). The maintainer reads every verse before
it goes in.

## Documentation

- Keep documentation up to date
- Use clear, concise language
- Include examples where appropriate
- Document any breaking changes

## Testing

- Write tests for new features
- Ensure existing tests pass
- Follow the testing guidelines in the project
- Use Vitest, and put tests next to the code they cover (`data.test.ts`)

## Questions and Support

If you have questions or need support:

- Check the existing documentation
- [Open an issue](https://github.com/israelmitolu/Practical-Faith/issues/new/choose)
- Contact the maintainers

Thank you for contributing to Practical Faith!
