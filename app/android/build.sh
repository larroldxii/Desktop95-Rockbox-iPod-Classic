#!/bin/sh
# Builds the APK with kotlinc and the Android tools packaged in Ubuntu: aapt, proguard, dalvik-exchange, zipalign, apksigner, dexdump.
# usage: KOTLIN_HOME=<unpacked kotlin-compiler 1.9.25> KEYSTORE_PASSWORD=... build.sh <keystore> <out.apk>   (full paths)
set -e
: "${KEYSTORE_PASSWORD:?set it to the keystore password}"
cd "$(dirname "$0")"; P=/usr/lib/android-sdk/platforms/android-23/android.jar; B=$(mktemp -d)
aapt package -f -M AndroidManifest.xml -S res -A ../core -I $P -F $B/a.apk
mkdir $B/r; aapt package -f -m -M AndroidManifest.xml -S res -I $P -J $B/r
javac -nowarn -source 8 -target 8 -bootclasspath $P -d $B/r $(find $B/r -name R.java) 2>/dev/null
# Class-style lambdas and plain string building, because the dex tool predates invokedynamic.
"$KOTLIN_HOME/bin/kotlinc" -jvm-target 1.8 -no-jdk -Xlambdas=class -Xsam-conversions=class -Xstring-concat=inline -cp $P:$B/r -d $B/app.jar src
proguard @shrink.pro -injars "$B/app.jar:$B/r(**.class):$KOTLIN_HOME/lib/kotlin-stdlib.jar(!META-INF/**)" -outjars $B/small.jar -libraryjars $P > $B/shrink.log || { cat $B/shrink.log; exit 1; }
dalvik-exchange --dex --min-sdk-version=26 --output=$B/classes.dex $B/small.jar
# Android has no LambdaMetafactory, so such a call would crash the app. Kotlin 2's library contains some; 1.9.25 doesn't.
if dexdump -d $B/classes.dex | grep -q invoke-custom; then echo "invokedynamic left in the dex: use Kotlin 1.9.25"; exit 1; fi
(cd $B && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 $B/a.apk $B/b.apk
apksigner sign --ks "$1" --ks-pass env:KEYSTORE_PASSWORD --out "$2" $B/b.apk
echo "work files: $B"
