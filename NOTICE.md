# Third-party parts

The [MIT license](LICENSE) covers this project's own code, including the artwork it draws. It does not cover the parts below, which belong to others and keep their own licenses:

- Adobe Helvetica bitmap fonts: the notices below.
- Terminus fonts: [SIL Open Font License 1.1](licenses/Terminus-OFL.txt).
- `app/windows/webview2/WebView2Loader.dll`, also next to the Windows app: [Microsoft's license](licenses/WebView2Loader.txt).
- The Windows setup file is made with [NSIS](https://nsis.sourceforge.io), and contains its installer code under the zlib/libpng license.
- Kotlin standard library, inside the Android app: [Apache License 2.0](licenses/Kotlin-Apache-2.0.txt).
- Rust packages inside the Windows app: listed in `app/windows/Cargo.lock`, each under its own license.

- Rockbox: `app/core/startup/*.ipod`, also inside both apps, are modified builds of Rockbox 4.0 and, with `-dev` in their name, of its development version, and `app/rockbox/full-screen-startup.patch` and `full-screen-startup-dev.patch` are the changes to them. Copyright the Rockbox contributors, [GNU GPL, version 2 or later](licenses/Rockbox-GPL-2.0.txt), no warranty. Source: https://github.com/Rockbox/rockbox at tag `v4.0-final` and at commit `13a4ff189b521dac30e00b8c6f218b04bcb35278` plus those patches, all attached to the release.

The rest of Rockbox, such as its codecs and plugins, is not included. This project is not affiliated with Apple, Microsoft or Rockbox.

## Fonts

The theme's bitmap fonts come from the Rockbox source (github.com/Rockbox/rockbox, `fonts/`). They are packed into `app/core/template.js`, the built theme and the apps. Notices from the font files:

### 15-Adobe-Helvetica

```
$XConsortium: helvR12.bdf,v 1.15 95/01/26 18:02:58 gildea Exp $
$Id$

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 14-Adobe-Helvetica-Bold

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 16-Adobe-Helvetica-Bold

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 18-Adobe-Helvetica

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 18-Adobe-Helvetica-Bold

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 27-Adobe-Helvetica-Bold

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 16-Terminus

```
"Copyright (C) 2020 Dimitar Toshkov Zhekov"
"Licensed under the SIL Open Font License, Version 1.1"
```

### 16-Terminus-Bold

```
"Copyright (C) 2020 Dimitar Toshkov Zhekov"
"Licensed under the SIL Open Font License, Version 1.1"
```

### 35-Adobe-Helvetica-Bold

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 21-Adobe-Helvetica

```
$Xorg: $
ISO10646-1 extension by Markus Kuhn <mkuhn@acm.org>, 2001-03-20

+
 Copyright 1984-1989, 1994 Adobe Systems Incorporated.
 Copyright 1988, 1994 Digital Equipment Corporation.

 Adobe is a trademark of Adobe Systems Incorporated which may be
 registered in certain jurisdictions.
 Permission to use these trademarks is hereby granted only in
 association with the images described in this file.

 Permission to use, copy, modify, distribute and sell this software
 and its documentation for any purpose and without fee is hereby
 granted, provided that the above copyright notices appear in all
 copies and that both those copyright notices and this permission
 notice appear in supporting documentation, and that the names of
 Adobe Systems and Digital Equipment Corporation not be used in
 advertising or publicity pertaining to distribution of the software
 without specific, written prior permission.  Adobe Systems and
 Digital Equipment Corporation make no representations about the
 suitability of this software for any purpose.  It is provided "as
 is" without express or implied warranty.
-
"Copyright (c) 1984, 1987 Adobe Systems Incorporated. All Rights Reserved. Copyright (c) 1988, 1991 Digital Equipment Corporation. All Rights Reserved."
"Helvetica is a trademark of Linotype-Hell AG and/or its subsidiaries.  "
```

### 20-Terminus

```
"Copyright (C) 2020 Dimitar Toshkov Zhekov"
"Licensed under the SIL Open Font License, Version 1.1"
```
