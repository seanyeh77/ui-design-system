import * as UI from '../../index';

export const dsCard = { group: 'Code', height: 440 };

export const before = [
  'static long sum(const int *a, int n)',
  '{',
  '    long s = 0;',
  '    for (int i = 0; i <= n; i++)',
  '        s += a[i];',
  '    return s;',
  '}',
  '',
  'static void usage(void)',
  '{',
  '    fprintf(stderr, "usage: sum N\\n");',
  '    fprintf(stderr, "prints the sum of 1 to N\\n");',
  '}',
  '',
  'int main(int argc, char **argv)',
  '{',
  '    if (argc < 2)',
  '        return 1;',
  '    int n = atoi(argv[1]);',
  '    int *a = malloc(n * sizeof(int));',
  '    for (int i = 0; i < n; i++)',
  '        a[i] = i + 1;',
  '    printf("%ld\\n", sum(a, n));',
  '    return 0;',
  '}',
].join('\n');
export const after = before
  .replace('i <= n', 'i < n')
  .replace('    int *a = malloc(n * sizeof(int));', '    int *a = calloc(n, sizeof(int));\n    if (!a)\n        return 1;')
  .replace('    return 0;\n}', '    free(a);\n    return 0;\n}');

export default function Preview() {
  return <UI.DiffView fileName="sum.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={after} />;
}
