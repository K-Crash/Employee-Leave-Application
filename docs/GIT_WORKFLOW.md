# Git & GitHub Workflow Guide (`GIT_WORKFLOW.md`)

## 1. Branching Strategy

- **`main`**: Protected default branch. Must always build (`npm run build`) and pass all automated tests (`npm test`).
- **Milestone Feature Branches**: Short-lived branches created per milestone or feature and merged into `main` using `--no-ff` (non-fast-forward) merge commits so milestone history remains visible:
  - `feature/m2-react-core-views-routing` — Milestone 2 (Viray): React functional components, CvSU Green theme, layout, and React Router v6 setup.
  - `feature/m3-express-api-mongoose` — Milestone 3 (Marayag): Mongoose schemas, Express REST endpoints, session auth, RBAC, upload validation, and seed script.
  - `feature/m4-integration-responsive-testing` — Milestone 4 (Espineli, Marayag, Viray): API client integration, responsive 375 px mobile pass, and Jest + Supertest suites.
  - `docs/m5-readme-deployment` — Milestone 5 (Espineli, Marayag, Viray): Complete documentation, API reference, testing report, wireframes, and deployment guide.

---

## 2. Commit Message Convention (Conventional Commits)

Every commit message follows the format:

```
<type>(<scope>): <concise imperative summary>
```

Allowed types:
- `feat`: A new feature, endpoint, model, or React view
- `fix`: A bug fix or validation correction
- `docs`: Documentation updates (`README.md`, `docs/*.md`, wireframes)
- `test`: Automated Jest/Supertest tests, Postman collection, or `.http` files
- `style`: CSS / responsive design / CvSU theme refinements
- `refactor`: Internal code restructuring without behavior change
- `chore`: Build scripts, dependencies, `.gitignore`, or repository configuration

---

## 3. Pull Request & Review Checklist

Before merging any branch into `main`:
1. Verify `git status` contains **no** `.env` files, `node_modules/`, or user-uploaded files in `server/uploads/`.
2. Run `npm test` and confirm all 5 Jest + Supertest suites pass.
3. Run `npm run build` and confirm Vite compiles with zero errors.
4. Test affected views at both `1280px` desktop and `375px` mobile viewports.
