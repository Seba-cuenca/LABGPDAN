package com.chequeo.seguridad

import android.app.Application
import com.chequeo.seguridad.watch.PackageChangeReceiver

class SecurityApp : Application() {
    override fun onCreate() {
        super.onCreate()
        PackageChangeReceiver.register(this)
    }
}
