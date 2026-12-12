package org.ckigroup.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import org.ckigroup.mobile.data.ApiClient
import org.ckigroup.mobile.data.AuthStore
import org.ckigroup.mobile.ui.AppRoot
import org.ckigroup.mobile.ui.theme.AppTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val store = AuthStore(applicationContext)
        val api = ApiClient(store)

        setContent {
            AppTheme {
                AppRoot(store = store, api = api)
            }
        }
    }
}
