import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function loadService(file) {
  const source = fs.readFileSync(new URL(`../src/services/${file}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require: () => ({ apiClient: async () => { throw new Error('Service unavailable'); } }),
  });
  return exports;
}

const { authService } = loadService('auth.service.ts');
await assert.rejects(authService.login('qa@example.com', 'not-a-real-password'), /Service unavailable/);
await assert.rejects(authService.register({ email: 'qa@example.com', password: 'not-a-real-password', firstName: 'QA', lastName: 'Test' }), /Service unavailable/);
console.log('PASS: failed account requests never fabricate a successful login. Payment boundaries covered in payments.test.ts.');
