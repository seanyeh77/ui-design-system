import * as UI from '../../index';

export default { title: 'Data/DiffView', component: UI.DiffView };

const before = [
  '#include <stdio.h>',
  '#include <stdlib.h>',
  '',
  '/* Sum of the first n numbers. */',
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
  '}',
  '',
  'int main(int argc, char **argv)',
  '{',
  '    if (argc < 2) {',
  '        usage();',
  '        return 1;',
  '    }',
  '    int n = atoi(argv[1]);',
  '    int *a = malloc(n * sizeof(int));',
  '    for (int i = 0; i < n; i++)',
  '        a[i] = i + 1;',
  '    printf("%ld\\n", sum(a, n));',
  '    return 0;',
  '}',
].join('\n');

const after = [
  '#include <stdio.h>',
  '#include <stdlib.h>',
  '',
  '/* Sum of the first n numbers. */',
  'static long sum(const int *a, int n)',
  '{',
  '    long s = 0;',
  '    for (int i = 0; i < n; i++)',
  '        s += a[i];',
  '    return s;',
  '}',
  '',
  'static void usage(void)',
  '{',
  '    fprintf(stderr, "usage: sum N\\n");',
  '}',
  '',
  'int main(int argc, char **argv)',
  '{',
  '    if (argc < 2) {',
  '        usage();',
  '        return 1;',
  '    }',
  '    int n = atoi(argv[1]);',
  '    int *a = calloc(n, sizeof(int));',
  '    if (!a)',
  '        return 1;',
  '    for (int i = 0; i < n; i++)',
  '        a[i] = i + 1;',
  '    printf("%ld\\n", sum(a, n));',
  '    free(a);',
  '    return 0;',
  '}',
].join('\n');

/** auto: side by side from 720 px of its own width, one merged column below. */
export const Default = {
  render: () => <UI.DiffView fileName="sum.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={after} />,
};

/** One merged column with two line-number columns, at any width. */
export const Unified = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <UI.DiffView fileName="sum.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={after} />
    </div>
  ),
};

/** Against a sample answer, side by side, without syntax colours. */
export const SplitPlain = {
  render: () => (
    <UI.DiffView layout="split" highlight={false} oldLabel="範例答案" newLabel="你的送出" oldText={'3\n1 2 3\n6\n'} newText={'3\n1 2 3\n7\nextra\n'} />
  ),
};

/** No difference: the whole file folds behind one bar. */
export const Same = {
  render: () => <UI.DiffView fileName="sum.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={before} />,
};
