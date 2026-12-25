import * as React from 'react';
import * as UI from '../../index';

export const dsCard = { group: 'Pages', height: 640, bodyStyle: 'padding: 0' };

export default function Preview() {
  const [error, setError] = React.useState<UI.SignupCardProps['error']>(null);
  return (
    <UI.SignupCard
      brand="專案中心"
      description="完成後會加入「資料結構」。"
      nameHint="會顯示在團體的成員清單"
      error={error}
      onSubmit={() => setError({ email: '這個 Email 已經註冊，請直接登入。' })}
      providers={[{ id: 'google', href: '#google' }]}
      links={[{ label: '已有帳號，前往登入', href: '#login' }]}
    />
  );
}
