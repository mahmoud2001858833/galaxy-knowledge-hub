import { createContext, useContext } from 'react';
import { isLeadRole, type TeamRole } from './teamApi';

/** أعضاء الفريق ما بيشوفوا النقاط بلوحتهم؛ المشرفون والرئيس فقط يرونها لأنهم يقيّمون غيرهم. */
export const hidesPoints = (roles: TeamRole[]) => !isLeadRole(roles);

export const HidePointsContext = createContext(false);
export const useHidePoints = () => useContext(HidePointsContext);
