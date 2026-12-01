package com.capacitorjs.plugins.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "App")
public class AppPlugin extends Plugin {

    @PluginMethod
    public void getState(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void getLaunchUrl(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void minimizeApp(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        android.os.Process.killProcess(android.os.Process.myPid());
    }

    @PluginMethod
    public void getInfo(PluginCall call) {
        call.resolve();
    }
}
