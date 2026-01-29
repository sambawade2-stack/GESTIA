@echo off
REM Script pour lancer GESTIA depuis un PC Windows
REM Remplacez 192.168.1.100 par l'adresse IP réelle de votre serveur

set SERVER_IP=192.168.1.100

echo Ouverture de GESTIA...
echo Adresse du serveur: %SERVER_IP%

REM Ouvrir le navigateur par défaut avec l'URL de l'application
start http://%SERVER_IP%

echo.
echo L'application GESTIA devrait s'ouvrir dans votre navigateur.
echo Si ce n'est pas le cas, ouvrez manuellement: http://%SERVER_IP%
echo.
pause

