
import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ENV } from "@/config/environment";
import { useGuataAvatar } from '@/hooks/useGuataAvatar';
import { useTranslation } from 'react-i18next';

interface GuataProfileProps {
  isConnected?: boolean;
  connectionChecking?: boolean;
}

const GuataProfile: React.FC<GuataProfileProps> = ({ 
  isConnected = true, 
  connectionChecking = false 
}) => {
  const avatarUrl = useGuataAvatar();
  const { t } = useTranslation('public');

  return (
    <div className="flex items-center space-x-3">
      <Avatar className="w-16 h-16 border-2 border-ms-primary-blue">
        <AvatarImage 
          src={avatarUrl}
          alt={t('guata.guide')}
          className="object-cover"
        />
        <AvatarFallback className="bg-ms-primary-blue text-primary-foreground font-bold text-lg">
          G
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-primary-foreground">{ENV.GUATA.NAME}</h1>
        <p className="text-primary-foreground/80 text-sm">{t('guata.guide')}</p>
        {connectionChecking && (
          <p className="text-xs text-ms-secondary-yellow">{t('guata.connecting')}</p>
        )}
        {!connectionChecking && (
          <p className="text-xs text-primary-foreground/80">
            {t(isConnected ? 'guata.ready' : 'guata.unavailable')}
          </p>
        )}
      </div>
    </div>
  );
};

export default GuataProfile;
